import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { DashboardStore } from './dashboard.store';
import { DashboardApi, DashboardData } from '../data/dashboard.api';
import { AuthService } from '../../../core/auth/auth.service';
import { Weed } from '../../../shared/models/weed';

describe('DashboardStore', () => {
  const author = { id: 'u1', name: 'Aigerim', role: 'agronomist' } as const;
  const ref: Pick<Weed, 'harmfulness' | 'threshold' | 'identification' | 'control'> = {
    harmfulness: 'high',
    threshold: 5,
    identification: [],
    control: [],
  };
  const data: DashboardData = {
    fields: [
      { id: 'f1', name: 'North', crop: 'wheat', areaHa: 100, ownerId: 'u2' },
      { id: 'f2', name: 'South', crop: 'barley', areaHa: 50, ownerId: 'u2' },
      { id: 'f3', name: 'New', crop: 'corn', areaHa: 10, ownerId: 'u3' },
    ],
    weeds: [
      {
        id: 'oat',
        name: 'Wild oat',
        latinName: 'Avena fatua',
        type: 'monocot',
        lifecycle: 'annual',
        ...ref,
      },
      {
        id: 'thistle',
        name: 'Thistle',
        latinName: 'Cirsium arvense',
        type: 'dicot',
        lifecycle: 'perennial',
        ...ref,
      },
    ],
    detections: [
      // old scan of North — must be ignored in favour of the latest one
      {
        id: 'd1',
        fieldId: 'f1',
        detectedAt: '2026-11-01T10:00:00Z',
        modelVersion: 'v1',
        verified: true,
        weeds: [{ weedId: 'oat', confidence: 0.9, density: 2 }],
      },
      {
        id: 'd2',
        fieldId: 'f1',
        detectedAt: '2026-12-01T10:00:00Z',
        modelVersion: 'v1',
        verified: false,
        weeds: [
          { weedId: 'oat', confidence: 0.9, density: 25 },
          { weedId: 'thistle', confidence: 0.8, density: 10 },
        ],
      },
      {
        id: 'd3',
        fieldId: 'f2',
        detectedAt: '2026-12-02T10:00:00Z',
        modelVersion: 'v1',
        verified: true,
        weeds: [{ weedId: 'thistle', confidence: 0.85, density: 5 }],
      },
    ],
    tasks: [
      {
        id: 'a',
        fieldId: 'f1',
        createdBy: author,
        title: 'Late',
        status: 'todo',
        priority: 'high',
        dueDate: '2026-12-10',
      },
      {
        id: 'b',
        fieldId: 'f2',
        createdBy: author,
        title: 'Soon',
        status: 'in-progress',
        priority: 'low',
        dueDate: '2026-12-20',
      },
      {
        id: 'c',
        fieldId: 'f1',
        createdBy: author,
        title: 'Late but done',
        status: 'done',
        priority: 'low',
        dueDate: '2026-12-01',
      },
      {
        id: 'd',
        fieldId: 'f2',
        createdBy: author,
        title: 'No date',
        status: 'todo',
        priority: 'low',
      },
    ],
  };

  function setup(load: DashboardApi['load'], agronomist = true) {
    TestBed.configureTestingModule({
      providers: [
        DashboardStore,
        { provide: DashboardApi, useValue: { load } },
        {
          provide: AuthService,
          useValue: {
            isAgronomist: signal(agronomist),
            currentUser: signal({ id: 'u2' }),
          },
        },
      ],
    });
    return TestBed.inject(DashboardStore);
  }

  it('computes infestation statistics from the latest scan of each field', async () => {
    const store = setup(() => of(data));
    await store.load();

    expect(store.fieldCount()).toBe(3);
    expect(store.totalArea()).toBe(160);
    expect(store.scanCount()).toBe(3);
    expect(store.unverifiedCount()).toBe(1);
    expect(store.avgDensity()).toBe(20); // (35 + 5) / 2, unscanned field ignored
    expect(store.highInfestationFields()).toBe(1);
    expect(store.infestationByField().map((b) => [b.label, b.value])).toEqual([
      ['North', 35],
      ['South', 5],
    ]);
    expect(store.speciesDistribution().map((b) => [b.label, b.value])).toEqual([
      ['Wild oat', 25],
      ['Thistle', 15],
    ]);
  });

  it('counts overdue treatments and lists deadlines nearest first', async () => {
    const store = setup(() => of(data));
    store.today.set('2026-12-14');
    await store.load();

    expect(store.overdueTasks()).toBe(1);
    expect(store.deadlines().map((d) => [d.title, d.status, d.fieldName])).toEqual([
      ['Late', 'overdue', 'North'],
      ['Soon', 'upcoming', 'South'],
    ]);
  });

  it('asks the API only for own fields when the user is a farmer', async () => {
    const load = vi.fn(() => of(data));
    const store = setup(load, false);
    await store.load();
    expect(load).toHaveBeenCalledWith('u2');
  });

  it('handles no data without dividing by zero', async () => {
    const store = setup(() => of({ fields: [], detections: [], weeds: [], tasks: [] }));
    await store.load();
    expect(store.avgDensity()).toBe(0);
  });

  it('switches to the error state when loading fails', async () => {
    const store = setup(() => throwError(() => new Error('down')));
    await store.load();
    expect(store.state().status).toBe('error');
  });
});
