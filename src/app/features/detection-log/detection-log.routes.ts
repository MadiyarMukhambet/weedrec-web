import { Routes } from '@angular/router';
import { DetectionLogPage } from './pages/detection-log-page';
import { DetectionLogApi } from './data/detection-log.api';
import { DetectionLogStore } from './state/detection-log.store';

/** Detection log routes; API and store live only while the user is in /log. */
// PERF-BASELINE: eager routes (pages imported statically)
export const DETECTION_LOG_ROUTES: Routes = [
  {
    path: '',
    providers: [DetectionLogApi, DetectionLogStore],
    component: DetectionLogPage,
  },
];
