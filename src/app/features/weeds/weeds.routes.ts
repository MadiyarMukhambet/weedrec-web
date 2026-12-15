import { Routes } from '@angular/router';
import { WeedsApi } from './data/weeds.api';
import { WeedsStore } from './state/weeds.store';

/** Weed guide routes, lazy-loaded; the store keeps the search while moving list ↔ detail. */
export const WEEDS_ROUTES: Routes = [
  {
    path: '',
    providers: [WeedsApi, WeedsStore],
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/weed-guide-page').then((m) => m.WeedGuidePage),
      },
      {
        path: ':id',
        loadComponent: () => import('./pages/weed-detail-page').then((m) => m.WeedDetailPage),
      },
    ],
  },
];
