import { DeferBlockState, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { DetectionLogPage } from './detection-log-page';
import { DetectionLogStore, SEARCH_DEBOUNCE_MS } from '../state/detection-log.store';
import { DetectionLogApi } from '../data/detection-log.api';
import { AuthService } from '../../../core/auth/auth.service';
import { LogSource } from '../state/log-rows';

describe('DetectionLogPage', () => {
  // jsdom has no layout and no Element.scrollTo, which the virtual scroll viewport calls.
  beforeAll(() => {
    Element.prototype.scrollTo ??= () => undefined;
  });

  const source: LogSource = {
    fields: [{ id: 'f1', name: 'North', crop: 'wheat', areaHa: 100, ownerId: 'u2' }],
    weeds: [
      {
        id: 'oat',
        name: 'Wild oat',
        latinName: 'Avena fatua',
        type: 'monocot',
        lifecycle: 'annual',
        harmfulness: 'high',
        threshold: 5,
        identification: [],
        control: [],
      },
    ],
    detections: [
      {
        id: 'd1',
        fieldId: 'f1',
        detectedAt: '2026-06-01T10:00:00Z',
        modelVersion: 'v1',
        verified: true,
        weeds: [
          { weedId: 'oat', confidence: 0.9, density: 9.5 },
          { weedId: 'ghost', confidence: 0.6, density: 2 },
        ],
      },
      {
        id: 'd2',
        fieldId: 'f1',
        detectedAt: '2026-07-01T10:00:00Z',
        modelVersion: 'v1',
        verified: false,
        weeds: [{ weedId: 'oat', confidence: 0.7, density: 16.2 }],
      },
    ],
  };

  /** One species on each of `n` scans: a table taller than any screen. */
  const manyRows = (n: number): LogSource => ({
    ...source,
    detections: Array.from({ length: n }, (_, i) => ({
      id: `m${i}`,
      fieldId: 'f1',
      detectedAt: new Date(Date.UTC(2026, 5, 1, 0, i)).toISOString(),
      modelVersion: 'v1',
      verified: true,
      weeds: [{ weedId: 'oat', confidence: 0.9, density: 1 }],
    })),
  });

  async function render(data: LogSource = source) {
    TestBed.configureTestingModule({
      imports: [DetectionLogPage],
      providers: [
        DetectionLogStore,
        { provide: DetectionLogApi, useValue: { load: () => of(data) } },
        {
          provide: AuthService,
          useValue: { isAgronomist: signal(true), currentUser: signal({ id: 'u1' }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(DetectionLogPage);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const store = TestBed.inject(DetectionLogStore);
    const update = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
    };
    /** The search filters the table only after a pause in typing. */
    const afterTyping = async () => {
      await update(); // the keystroke's own change detection starts the debounce timer
      await new Promise((resolve) => setTimeout(resolve, SEARCH_DEBOUNCE_MS));
      await update();
    };
    return { el, store, update, afterTyping, fixture };
  }

  const rowTexts = (el: HTMLElement) =>
    [...el.querySelectorAll('app-log-row')].map((r) => r.textContent ?? '');

  it('shows one row per species on each scan, newest first', async () => {
    const { el } = await render();
    const rows = rowTexts(el);
    expect(rows.length).toBe(3);
    expect(rows[0]).toContain('16.2');
  });

  it('filters rows by the search text', async () => {
    const { el, store, afterTyping } = await render();
    store.setText('ghost');
    await afterTyping();
    expect(rowTexts(el).length).toBe(1);
    expect(el.querySelector('.summary')!.textContent).toContain('1 rows');
  });

  it('shows a message when nothing matches', async () => {
    const { el, store, afterTyping } = await render();
    store.setText('no such weed');
    await afterTyping();
    expect(rowTexts(el).length).toBe(0);
    expect(el.textContent).toContain('No detections match the filters.');
    expect(el.querySelector('.summary')!.textContent).toContain('0% avg confidence');
  });

  it('highlights the hovered row and shows it in the side panel', async () => {
    const { el, update } = await render();
    const row = el.querySelectorAll('app-log-row')[0];
    row.dispatchEvent(new MouseEvent('mouseenter'));
    await update();
    expect(row.classList).toContain('highlighted');
    expect(el.querySelector('.details')!.textContent).toContain('Wild oat');

    row.dispatchEvent(new MouseEvent('mouseleave'));
    await update();
    expect(row.classList).not.toContain('highlighted');
    expect(el.querySelector('.details')).toBeNull();
  });

  it('loads the Top species chart only when its card scrolls into view', async () => {
    const { el, fixture } = await render();
    expect(el.querySelector('.chart-placeholder')).not.toBeNull();
    expect(el.querySelector('app-bar-chart')).toBeNull();

    const [chart] = await fixture.getDeferBlocks();
    await chart.render(DeferBlockState.Complete);
    expect(el.querySelector('app-bar-chart')).not.toBeNull();
    expect(el.querySelector('.chart-placeholder')).toBeNull();
  });

  describe('with thousands of rows', () => {
    it('renders only the rows near the visible part of the table', async () => {
      const { el } = await render(manyRows(2000));
      const rendered = el.querySelectorAll('app-log-row').length;
      expect(rendered).toBeGreaterThan(0);
      expect(rendered).toBeLessThan(60);
    });

    it('tells screen readers the full size of the table and each row position', async () => {
      const { el } = await render(manyRows(2000));
      // the header is row 1, data rows start at 2
      expect(el.querySelector('[role="table"]')!.getAttribute('aria-rowcount')).toBe('2001');
      expect(el.querySelector('app-log-row')!.getAttribute('aria-rowindex')).toBe('2');
    });

    it('scrolls back to the top when the sort changes', async () => {
      const scrollTo = vi.spyOn(CdkVirtualScrollViewport.prototype, 'scrollToIndex');
      const { el, update } = await render(manyRows(2000));
      scrollTo.mockClear();
      el.querySelector<HTMLButtonElement>('button.sortable')!.click();
      await update();
      expect(scrollTo).toHaveBeenCalledWith(0);
      scrollTo.mockRestore();
    });
  });

  it('sorts by density when the column header is clicked', async () => {
    const { el, update } = await render();
    const header = [...el.querySelectorAll<HTMLButtonElement>('button.sortable')].find((b) =>
      b.textContent!.includes('Density'),
    )!;
    header.click(); // density, descending
    header.click(); // density, ascending
    await update();
    expect(rowTexts(el)[0]).toContain('2.0');
  });
});
