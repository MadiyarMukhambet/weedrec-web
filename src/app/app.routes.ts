import { Routes } from '@angular/router';
import { agronomistGuard, authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  // Login page is rendered without the shell (no toolbar or sidenav)
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login-page').then((m) => m.LoginPage),
  },

  // Everything else lives inside the Shell and requires a signed-in user
  {
    path: '',
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard-page').then((m) => m.DashboardPage),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/auth/pages/profile-page').then((m) => m.ProfilePage),
      },
      {
        path: 'users',
        canActivate: [agronomistGuard],
        loadComponent: () => import('./features/auth/pages/users-page').then((m) => m.UsersPage),
      },
      {
        path: 'weeds',
        loadChildren: () => import('./features/weeds/weeds.routes').then((m) => m.WEEDS_ROUTES),
      },
      {
        path: 'fields',
        loadChildren: () => import('./features/fields/fields.routes').then((m) => m.FIELDS_ROUTES),
      },
      {
        path: 'log',
        loadChildren: () =>
          import('./features/detection-log/detection-log.routes').then(
            (m) => m.DETECTION_LOG_ROUTES,
          ),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
