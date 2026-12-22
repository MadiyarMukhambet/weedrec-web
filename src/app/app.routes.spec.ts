import { Route, Routes } from '@angular/router';
import { routes } from './app.routes';
import { WEEDS_ROUTES } from './features/weeds/weeds.routes';
import { FIELDS_ROUTES } from './features/fields/fields.routes';
import { DETECTION_LOG_ROUTES } from './features/detection-log/detection-log.routes';

/** Every route of a tree, children included. */
const flatten = (list: Routes): Route[] => list.flatMap((r) => [r, ...flatten(r.children ?? [])]);

describe('routes', () => {
  // Each page is its own chunk, downloaded on first visit: the initial bundle holds only
  // the router, the guards and the code shared by all pages.
  it.each([
    ['app', routes],
    ['weeds', WEEDS_ROUTES],
    ['fields', FIELDS_ROUTES],
    ['detection log', DETECTION_LOG_ROUTES],
  ])('%s routes load their pages lazily', (_name, tree) => {
    const eager = flatten(tree).filter((r) => r.component);
    expect(eager.map((r) => r.path)).toEqual([]);
  });

  it('every lazy route resolves to a page or a route list', async () => {
    for (const route of flatten(routes)) {
      if (route.loadComponent) expect(await route.loadComponent()).toBeTruthy();
      if (route.loadChildren) expect(await route.loadChildren()).toBeTruthy();
    }
  });
});
