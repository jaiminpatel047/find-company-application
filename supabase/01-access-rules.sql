-- =============================================================================
-- findCampny: access rules (row level security)
--
-- Run in Supabase: Dashboard > SQL Editor > paste the whole file > Run.
-- It runs as one transaction: if any step fails, nothing is changed.
-- It changes who can read and write rows. It does not change or delete your data.
--
--                      Visitor     Member (has a row in public.users)     Admin
--   companies          read        read, mark as applied                  everything
--   hrs, technologies,
--   locations,
--   company_technologies  read     read                                   everything
--   applications       -           read all, add                          everything
--   email_templates    -           read                                   everything
--   users              -           own profile (not role or email)        everything
--
-- Signing up is not enough to be a member: an admin must have added the person.
--
-- NOT covered here: visitors can still read companies.notes, because it is a column of a
-- table the public page needs. See 02-hide-private-columns.sql. HR emails and phones also
-- stay readable, because the public page shows them.
--
-- BEFORE RUNNING, run these two checks on their own:
--
--   1. You must be listed as an admin, with a matching login:
--        select u.email, u.role from public.users u
--        join auth.users a on a.id::text = u.id::text where u.role = 'admin';
--
--   2. This should return no rows. A trigger that adds every new sign-up to
--      public.users would make every stranger who signs up a member:
--        select tgname, pg_get_triggerdef(oid) from pg_trigger
--        where tgrelid = 'auth.users'::regclass and not tgisinternal;
-- =============================================================================

begin;

-- Stop here rather than lock everyone out
do $$
begin
  if not exists (
    select 1 from public.users u
    join auth.users a on a.id::text = u.id::text
    where u.role = 'admin'
  ) then
    raise exception 'No admin with a login was found in public.users. Nothing was changed.';
  end if;
end $$;

-- Helper functions live outside "public", so they cannot be called through the API
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Keep a copy of the current rules, so they can be looked up or restored
create table if not exists private.policies_before_access_rules as
  select now() as saved_at, * from pg_policies where schemaname = 'public';

-- "security definer" lets these read public.users without triggering its own rules
create or replace function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users where id::text = (select auth.uid())::text);
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.users where id::text = (select auth.uid())::text and role = 'admin'
  );
$$;

revoke all on function private.is_member(), private.is_admin() from public, anon;
grant execute on function private.is_member(), private.is_admin() to authenticated;

-- Remove the existing rules: rules add up, so one old "allow all" would undo the new ones
do $$
declare
  old record;
begin
  for old in
    select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('companies', 'company_technologies', 'hrs',
      'technologies', 'locations', 'applications', 'email_templates', 'users')
  loop
    execute format('drop policy %I on public.%I', old.policyname, old.tablename);
  end loop;
end $$;

alter table public.companies            enable row level security;
alter table public.company_technologies enable row level security;
alter table public.hrs                  enable row level security;
alter table public.technologies         enable row level security;
alter table public.locations            enable row level security;
alter table public.applications         enable row level security;
alter table public.email_templates      enable row level security;
alter table public.users                enable row level security;

-- Second lock for visitors: no writing at all, and no access to the private tables
revoke insert, update, delete, truncate on public.companies, public.company_technologies,
  public.hrs, public.technologies, public.locations from anon;
revoke all on public.applications, public.email_templates, public.users from anon;

-- ---------- Public directory: everyone reads, admins write ----------
create policy "Everyone can read" on public.companies            for select to anon, authenticated using (true);
create policy "Everyone can read" on public.company_technologies for select to anon, authenticated using (true);
create policy "Everyone can read" on public.hrs                  for select to anon, authenticated using (true);
create policy "Everyone can read" on public.technologies         for select to anon, authenticated using (true);
create policy "Everyone can read" on public.locations            for select to anon, authenticated using (true);

create policy "Admins can do everything" on public.companies            for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can do everything" on public.company_technologies for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can do everything" on public.hrs                  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can do everything" on public.technologies         for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can do everything" on public.locations            for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- "Apply" marks the company as applied. Members may change only that; the trigger blocks the rest.
create policy "Members can mark as applied" on public.companies for update to authenticated
  using ((select private.is_member())) with check ((select private.is_member()));

create or replace function private.limit_company_changes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' or private.is_admin() then
    return new;
  end if;
  if new.status is distinct from 'applied'
    or (to_jsonb(new) - 'status' - 'applied_at') is distinct from (to_jsonb(old) - 'status' - 'applied_at')
  then
    raise exception 'Only an admin can change company details.' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists limit_company_changes on public.companies;
create trigger limit_company_changes before update on public.companies
  for each row execute function private.limit_company_changes();

-- ---------- Applications: members read and add, admins do everything ----------
create policy "Members can read" on public.applications for select to authenticated
  using ((select private.is_member()));
create policy "Members can add" on public.applications for insert to authenticated
  with check ((select private.is_member()));
create policy "Admins can do everything" on public.applications for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- Email templates: members read, admins do everything ----------
create policy "Members can read" on public.email_templates for select to authenticated
  using ((select private.is_member()));
create policy "Admins can do everything" on public.email_templates for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- Users: own profile only, admins do everything ----------
create policy "Users can read their own profile" on public.users for select to authenticated
  using (id::text = (select auth.uid())::text);
create policy "Users can update their own profile" on public.users for update to authenticated
  using (id::text = (select auth.uid())::text) with check (id::text = (select auth.uid())::text);
create policy "Admins can do everything" on public.users for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Without this, a user could make themselves an admin by updating their own row
create or replace function private.limit_profile_changes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' or private.is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role or new.email is distinct from old.email then
    raise exception 'Only an admin can change a role or email.' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists limit_profile_changes on public.users;
create trigger limit_profile_changes before update on public.users
  for each row execute function private.limit_profile_changes();

commit;

-- =============================================================================
-- AFTER RUNNING
--
--   Every table in "public" should show rowsecurity = true. If another table shows false,
--   it is still open to everyone:
--     select tablename, rowsecurity from pg_tables where schemaname = 'public';
--
--   People who can log in but are not members (they lose access to applications).
--   Add them on the app's Users page or in public.users if they should have access:
--     select a.email from auth.users a
--     where not exists (select 1 from public.users u where u.id::text = a.id::text);
--
--   The old rules, if you need to look one up:
--     select * from private.policies_before_access_rules;
-- =============================================================================
