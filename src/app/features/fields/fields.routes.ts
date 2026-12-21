import { Routes } from '@angular/router';
import { FieldListPage } from './pages/field-list-page';
import { FieldDetailPage } from './pages/field-detail-page';
import { FieldsApi } from './data/fields.api';
import { FieldsStore } from './state/fields.store';

/**
 * Fields feature routes.
 * FieldsApi and FieldsStore are provided HERE (hierarchical DI): one instance shared
 * by the list and detail pages, created on entering the feature and invisible to other features.
 */
// PERF-BASELINE: eager routes (pages imported statically)
export const FIELDS_ROUTES: Routes = [
  {
    path: '',
    providers: [FieldsApi, FieldsStore],
    children: [
      {
        path: '',
        component: FieldListPage,
      },
      {
        path: ':id',
        component: FieldDetailPage,
      },
    ],
  },
];
