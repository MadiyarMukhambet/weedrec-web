import { Type } from '@angular/core';
import { DetectionLogPage } from './pages/detection-log-page';
import { LogRow } from './components/log-row';
import { LogFilters } from './components/log-filters';

/** Reads the compiled component definition (`ɵcmp`), where Angular stores the strategy. */
const isOnPush = (component: Type<unknown>) =>
  (component as unknown as { ɵcmp: { onPush: boolean } }).ɵcmp.onPush;

describe('detection log change detection', () => {
  // With ~5000 rows, a component checked on every pass makes each hover or keystroke slow.
  it.each([
    ['DetectionLogPage', DetectionLogPage],
    ['LogRow', LogRow],
    ['LogFilters', LogFilters],
  ])('%s uses OnPush', (_name, component) => {
    expect(isOnPush(component)).toBe(true);
  });
});
