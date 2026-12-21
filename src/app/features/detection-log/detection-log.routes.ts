import { Routes } from '@angular/router';
import { DetectionLogApi } from './data/detection-log.api';
import { DetectionLogStore } from './state/detection-log.store';

/** Detection log routes; API and store live only while the user is in /log. */
export const DETECTION_LOG_ROUTES: Routes = [
  {
    path: '',
    providers: [DetectionLogApi, DetectionLogStore],
    loadComponent: () => import('./pages/detection-log-page').then((m) => m.DetectionLogPage),
  },
];
