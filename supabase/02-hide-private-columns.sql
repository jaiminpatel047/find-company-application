-- =============================================================================
-- findCampny: hide private company columns from visitors
--
-- PUBLISH THE APP FIRST. The live site must be a version whose company.service.ts has
-- PUBLIC_COLUMNS. Older versions ask for every column ("select *"), which Supabase refuses
-- once a column is hidden: visitors would see no companies.
-- Keep PUBLIC_COLUMNS and the column list below the same.
--
-- Run 01-access-rules.sql before this file.
--
-- Hides companies.notes, status and applied_at from visitors.
-- HR emails and phones stay visible, because the public page shows them.
-- People who are logged in but are not members no longer see companies.
-- =============================================================================

begin;

revoke select on public.companies from anon;
grant select (id, created_at, name, industry, location, address, website, linkedin_url)
  on public.companies to anon;

-- Column limits cannot tell a member from a stranger who signed up, so limit the rows instead
drop policy if exists "Everyone can read" on public.companies;
drop policy if exists "Visitors can read" on public.companies;
drop policy if exists "Members can read" on public.companies;
create policy "Visitors can read" on public.companies for select to anon using (true);
create policy "Members can read" on public.companies for select to authenticated
  using ((select private.is_member()));

commit;
