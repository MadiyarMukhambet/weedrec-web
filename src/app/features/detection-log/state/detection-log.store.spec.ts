import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { DetectionLogStore } from './detection-log.store';
import { DetectionLogApi } from '../data/detection-log.api';
import { AuthService } from '../../../core/auth/auth.service';
import { LogSource } from './log-rows';

describe('DetectionLogStore', () => {
  const source: LogSource = { fields: [], detections: [], weeds: [] };

  function setup(agronomist: boolean, load = vi.fn(() => of(source))) {
    TestBed.configureTestingModule({
      providers: [
        DetectionLogStore,
        { provide: DetectionLogApi, useValue: { load } },
        {
          provide: AuthService,
          useValue: { isAgronomist: signal(agronomist), currentUser: signal({ id: 'u2' }) },
        },
      ],
    });
    return { store: TestBed.inject(DetectionLogStore), load };
  }

  it('loads only own fields for a farmer', async () => {
    const { store, load } = setup(false);
    await store.load();
    expect(load).toHaveBeenCalledWith('u2');
    expect(store.source()).toEqual({ status: 'success', data: source });
  });

  it('builds the table rows once the data is loaded', async () => {
    const withRows: LogSource = {
      fields: [{ id: 'f1', name: 'North', crop: 'wheat', areaHa: 1, ownerId: 'u2' }],
      weeds: [],
      detections: [
        {
          id: 'd1',
          fieldId: 'f1',
          detectedAt: '2026-06-01T10:00:00Z',
          modelVersion: 'v1',
          verified: true,
          weeds: [
            { weedId: 'oat', confidence: 0.9, density: 9 },
            { weedId: 'thistle', confidence: 0.8, density: 3 },
          ],
        },
      ],
    };
    const { store } = setup(
      true,
      vi.fn(() => of(withRows)),
    );
    expect(store.rows()).toEqual([]);
    await store.load();
    expect(store.rows().map((r) => r.id)).toEqual(['d1:oat', 'd1:thistle']);
    expect(store.topSpecies().map((i) => i.label)).toEqual(['oat', 'thistle']);
  });

  it('loads all fields for an agronomist', async () => {
    const { store, load } = setup(true);
    await store.load();
    expect(load).toHaveBeenCalledWith(undefined);
  });

  it('shows an error when the API fails', async () => {
    const { store } = setup(
      true,
      vi.fn(() => throwError(() => new Error('boom'))),
    );
    await store.load();
    expect(store.source()).toEqual({ status: 'error', error: 'Could not load detection log' });
  });

  it('toggles the direction when the same column is sorted again', () => {
    const { store } = setup(true);
    store.toggleSort('density');
    expect(store.query().sort).toEqual({ key: 'density', dir: 'desc' });
    store.toggleSort('density');
    expect(store.query().sort).toEqual({ key: 'density', dir: 'asc' });
    store.toggleSort('fieldName');
    expect(store.query().sort).toEqual({ key: 'fieldName', dir: 'desc' });
  });

  it('keeps the search text when a filter changes', () => {
    const { store } = setup(true);
    store.setText('oat');
    store.setFilter({ onlyUnverified: true });
    expect(store.query().text).toBe('oat');
    expect(store.query().onlyUnverified).toBe(true);
  });

  it('remembers the highlighted row', () => {
    const { store } = setup(true);
    store.highlight('d1:oat');
    expect(store.highlightedId()).toBe('d1:oat');
    store.highlight(null);
    expect(store.highlightedId()).toBeNull();
  });

  describe('derived state', () => {
    const data: LogSource = {
      fields: [
        { id: 'f2', name: 'South', crop: 'barley', areaHa: 1, ownerId: 'u2' },
        { id: 'f1', name: 'North', crop: 'wheat', areaHa: 1, ownerId: 'u2' },
      ],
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
        {
          id: 'thistle',
          name: 'Creeping thistle',
          latinName: 'Cirsium arvense',
          type: 'dicot',
          lifecycle: 'perennial',
          harmfulness: 'high',
          threshold: 10,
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
            { weedId: 'oat', confidence: 0.9, density: 9 },
            { weedId: 'thistle', confidence: 0.8, density: 3 },
          ],
        },
        {
          id: 'd2',
          fieldId: 'f2',
          detectedAt: '2026-07-01T10:00:00Z',
          modelVersion: 'v1',
          verified: false,
          weeds: [{ weedId: 'oat', confidence: 0.7, density: 16 }],
        },
      ],
    };

    async function loaded() {
      const { store } = setup(
        true,
        vi.fn(() => of(data)),
      );
      await store.load();
      return store;
    }

    it('filters and sorts the visible rows from the query', async () => {
      const store = await loaded();
      store.setText('wild');
      await vi.waitFor(() =>
        expect(store.visibleRows().map((r) => r.id)).toEqual(['d2:oat', 'd1:oat']),
      );
    });

    it('summarises exactly the visible rows', async () => {
      const store = await loaded();
      store.setFilter({ onlyUnverified: true });
      expect(store.summary().rows).toBe(store.visibleRows().length);
      expect(store.summary().rows).toBe(1);
    });

    it('does not rebuild all rows when only the query changes', async () => {
      const store = await loaded();
      const before = store.rows();
      store.setText('wild');
      store.visibleRows();
      expect(store.rows()).toBe(before);
    });

    it('finds the hovered row', async () => {
      const store = await loaded();
      store.highlight('d1:thistle');
      expect(store.hoveredRow()?.weedName).toBe('Creeping thistle');
      store.highlight(null);
      expect(store.hoveredRow()).toBeNull();
    });

    describe('search debounce', () => {
      beforeEach(() => vi.useFakeTimers());
      afterEach(() => vi.useRealTimers());

      it('shows the typed text at once but filters only after a 250 ms pause', async () => {
        const store = await loaded();
        const all = store.visibleRows();
        for (const text of ['o', 'oa', 'oat']) {
          store.setText(text);
          TestBed.tick();
          await vi.advanceTimersByTimeAsync(100);
        }
        expect(store.query().text).toBe('oat');
        expect(store.visibleRows()).toBe(all); // not recalculated while typing

        await vi.advanceTimersByTimeAsync(149);
        expect(store.visibleRows()).toBe(all);

        await vi.advanceTimersByTimeAsync(1);
        expect(store.visibleRows().map((r) => r.id)).toEqual(['d2:oat', 'd1:oat']);
      });

      it('applies filters other than the text without waiting', async () => {
        const store = await loaded();
        store.setFilter({ onlyUnverified: true });
        expect(store.visibleRows().map((r) => r.id)).toEqual(['d2:oat']);
      });
    });

    it('lists fields and species by name for the filters', async () => {
      const store = await loaded();
      expect(store.fields().map((f) => f.name)).toEqual(['North', 'South']);
      expect(store.weeds().map((w) => w.name)).toEqual(['Creeping thistle', 'Wild oat']);
    });
  });
});
