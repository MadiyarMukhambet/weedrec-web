import { Routes } from '@angular/router';
import { DetectionLogApi } from './data/detection-log.api';

/**
 * Detection log routes. The API has no state, so it can stay on the route (the router keeps a
 * route's providers for the whole session); the store with the query is provided by the page.
 */
export const DETECTION_LOG_ROUTES: Routes = [
  {
    path: '',
    providers: [DetectionLogApi],
    loadComponent: () => import('./pages/detection-log-page').then((m) => m.DetectionLogPage),
  },
];
