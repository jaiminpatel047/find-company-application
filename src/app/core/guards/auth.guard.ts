import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from '../services/supabase.service';

export const authGuard: CanActivateFn = async () => {
  const sb = inject(SupabaseService);
  const router = inject(Router);
  const { data } = await sb.client.auth.getSession();
  return data.session ? true : router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = async () => {
  const sb = inject(SupabaseService);
  const router = inject(Router);
  const { data } = await sb.client.auth.getSession();
  return data.session ? router.createUrlTree(['/dashboard']) : true;
};

/** Hides admin pages in the UI. The data itself must be protected by Supabase row level security. */
export const adminGuard: CanActivateFn = async () => {
  const sb = inject(SupabaseService);
  const router = inject(Router);
  const role = await sb.ensureUserRole();
  return role === 'admin' ? true : router.createUrlTree(['/dashboard/companies']);
};
