import { Routes } from '@angular/router';
import { WeedGuidePage } from './pages/weed-guide-page';
import { WeedDetailPage } from './pages/weed-detail-page';
import { WeedsApi } from './data/weeds.api';
import { WeedsStore } from './state/weeds.store';

/** Weed guide routes; the store keeps the search while moving list ↔ detail. */
// PERF-BASELINE: eager routes (pages imported statically)
export const WEEDS_ROUTES: Routes = [
  {
    path: '',
    providers: [WeedsApi, WeedsStore],
    children: [
      {
        path: '',
        component: WeedGuidePage,
      },
      {
        path: ':id',
        component: WeedDetailPage,
      },
    ],
  },
];
