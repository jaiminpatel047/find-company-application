import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./landing/landing').then((m) => m.Landing),
  },
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'logout',
    loadComponent: () => import('./features/auth/logout/logout').then((m) => m.Logout),
  },

  // ── Protected (auth shell) ───────────────────────────────────────────────
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', redirectTo: 'companies', pathMatch: 'full' },
      {
        path: 'companies',
        loadComponent: () =>
          import('./features/companies/company-list/company-list').then((m) => m.CompanyList),
      },
      {
        path: 'applications',
        loadComponent: () =>
          import('./features/applications/application-list/application-list').then(
            (m) => m.ApplicationList,
          ),
      },
      {
        path: 'hrs',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/hrs/hr-list/hr-list').then((m) => m.HrList),
      },
      {
        path: 'technologies',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/technologies/technology-list').then((m) => m.TechnologyList),
      },
      {
        path: 'locations',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/locations/location-list').then((m) => m.LocationList),
      },
      {
        path: 'overview',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'email-templates',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/email-templates/email-template-list/email-template-list').then(
            (m) => m.EmailTemplateList,
          ),
      },
      {
        path: 'users',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/users/user-list/user-list').then((m) => m.UserList),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
