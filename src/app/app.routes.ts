import { Routes }                from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
{
  path: 'home',
  loadComponent: () => import('./landing/landing.component')
    .then(m => m.LandingComponent),
},
// change public root to redirect to /home
{ path: '', redirectTo: 'home', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component')
      .then(m => m.LoginComponent),
  },
  {
    path: 'logout',
    loadComponent: () => import('./features/auth/logout/logout.component')
      .then(m => m.LogoutComponent),
  },

  // ── Protected (auth shell) ───────────────────────────────────────────────
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell.component')
      .then(m => m.ShellComponent),
    children: [
      { path: '', redirectTo: 'companies', pathMatch: 'full' },
      {
        path: 'companies',
        loadComponent: () => import('./features/companies/company-list/company-list.component')
          .then(m => m.CompanyListComponent),
      },
      {
        path: 'applications',
        loadComponent: () => import('./features/applications/application-list/application-list.component')
          .then(m => m.ApplicationListComponent),
      },
      {
        path: 'hrs',
        loadComponent: () => import('./features/hrs/hr-list/hr-list.component')
          .then(m => m.HrListComponent),
      },
      {
        path: 'technologies',
        loadComponent: () => import('./features/technologies/technology-list.component')
          .then(m => m.TechnologyListComponent),
      },
      {
        path: 'locations',
        loadComponent: () => import('./features/locations/location-list.component')
          .then(m => m.LocationListComponent),
      },
      {
        path: 'overview',
        loadComponent: () => import('./features/dashboard/dashboard.component')
          .then(m => m.DashboardComponent),
      },
      {
        path: 'email-templates',
        loadComponent: () => import('./features/email-templates/email-template-list/email-template-list.component')
          .then(m => m.EmailTemplateListComponent),
      },
      {
        path: 'users',
        loadComponent: () => import('./features/users/user-list/user-list.component')
          .then(m => m.UserListComponent),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component')
          .then(m => m.ProfileComponent),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
