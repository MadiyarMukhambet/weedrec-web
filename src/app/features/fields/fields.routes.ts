import { Routes } from '@angular/router';
import { FieldsApi } from './data/fields.api';
import { FieldsStore } from './state/fields.store';

/**
 * Fields feature routes. Lazy-loaded only when the user navigates to /fields.
 * FieldsApi and FieldsStore are provided HERE (hierarchical DI): one instance shared
 * by the list and detail pages, created on entering the feature and invisible to other features.
 */
export const FIELDS_ROUTES: Routes = [
  {
    path: '',
    providers: [FieldsApi, FieldsStore],
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/field-list-page').then((m) => m.FieldListPage),
      },
      {
        path: ':id',
        loadComponent: () => import('./pages/field-detail-page').then((m) => m.FieldDetailPage),
      },
    ],
  },
];
