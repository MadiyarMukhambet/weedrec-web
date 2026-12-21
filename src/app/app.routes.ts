import { Routes } from '@angular/router';
import { agronomistGuard, authGuard, guestGuard } from './core/auth/auth.guard';
// PERF-BASELINE: eager routes. Every page is imported statically, so the whole app
// (all features, all Material components they use) ends up in the initial bundle.
import { LoginPage } from './features/auth/pages/login-page';
import { Shell } from './core/layout/shell';
import { DashboardPage } from './features/dashboard/pages/dashboard-page';
import { ProfilePage } from './features/auth/pages/profile-page';
import { UsersPage } from './features/auth/pages/users-page';
import { WEEDS_ROUTES } from './features/weeds/weeds.routes';
import { FIELDS_ROUTES } from './features/fields/fields.routes';
import { DETECTION_LOG_ROUTES } from './features/detection-log/detection-log.routes';

export const routes: Routes = [
  // Login page is rendered without the shell (no toolbar or sidenav)
  {
    path: 'login',
    canActivate: [guestGuard],
    component: LoginPage,
  },

  // Everything else lives inside the Shell and requires a signed-in user
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        component: DashboardPage,
      },
      {
        path: 'profile',
        component: ProfilePage,
      },
      {
        path: 'users',
        canActivate: [agronomistGuard],
        component: UsersPage,
      },
      {
        path: 'weeds',
        children: WEEDS_ROUTES,
      },
      {
        path: 'fields',
        children: FIELDS_ROUTES,
      },
      {
        path: 'log',
        children: DETECTION_LOG_ROUTES,
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
