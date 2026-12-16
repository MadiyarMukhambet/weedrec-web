import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { FieldsStore } from './fields.store';
import { FieldsApi } from '../data/fields.api';
import { NotificationService } from '../../../core/notifications/notification.service';
import { AuthService } from '../../../core/auth/auth.service';
import { Detection } from '../../../shared/models/detection';
import { TreatmentTask } from '../../../shared/models/treatment-task';
import { Weed } from '../../../shared/models/weed';

describe('FieldsStore', () => {
  const agronomistUser = { id: 'u1', name: 'Aigerim', role: 'agronomist' } as const;
  const farmerUser = { id: 'u2', name: 'Nurlan', role: 'farmer' } as const;
  const field = { id: 'f1', name: 'North', crop: 'wheat', areaHa: 100, ownerId: 'u2' };
  const weed: Weed = {
    id: 'oat',
    name: 'Wild oat',
    latinName: 'Avena fatua',
    type: 'monocot',
    lifecycle: 'annual',
    harmfulness: 'high',
    threshold: 5,
    identification: [],
    control: [
      {
        kind: 'chemical',
        action: 'Cereal graminicide',
        details: '',
        timing: '',
        cropGroup: 'grain',
      },
    ],
  };
  const oldScan: Detection = {
    id: 'd1',
    fieldId: 'f1',
    detectedAt: '2026-11-01T10:00:00Z',
    modelVersion: 'v1',
    verified: true,
    weeds: [{ weedId: 'oat', confidence: 0.9, density: 3 }],
  };
  const newScan: Detection = {
    ...oldScan,
    id: 'd2',
    detectedAt: '2026-12-01T10:00:00Z',
    verified: false,
    weeds: [{ weedId: 'oat', confidence: 0.9, density: 32 }],
  };
  const task: TreatmentTask = {
    id: 't1',
    fieldId: 'f1',
    title: 'Spray',
    status: 'todo',
    priority: 'high',
    createdBy: agronomistUser,
  };

  let api: Record<keyof FieldsApi, ReturnType<typeof vi.fn>>;
  let notifications: { push: ReturnType<typeof vi.fn>; send: ReturnType<typeof vi.fn> };
  let auth: {
    currentUser: ReturnType<typeof signal>;
    isAgronomist: ReturnType<typeof signal<boolean>>;
  };

  function setup(agronomist: boolean): FieldsStore {
    api = {
      getFields: vi.fn(() => of([field])),
      createField: vi.fn((f, ownerId) => of({ ...f, ownerId, id: 'f2' })),
      getWeeds: vi.fn(() => of([weed])),
      getDetections: vi.fn(() => of([oldScan, newScan])),
      verifyDetection: vi.fn((id) => of({ ...newScan, id, verified: true })),
      getTasks: vi.fn(() => of([task])),
      createTask: vi.fn((fieldId, t, createdBy) =>
        of({ ...t, id: 't2', fieldId, status: 'todo', createdBy }),
      ),
      updateTask: vi.fn((id, changes) => of({ ...task, id, ...changes })),
      deleteTask: vi.fn(() => of(undefined)),
    };
    notifications = { push: vi.fn(), send: vi.fn() };
    auth = {
      currentUser: signal(agronomist ? agronomistUser : farmerUser),
      isAgronomist: signal(agronomist),
    };
    TestBed.configureTestingModule({
      providers: [
        FieldsStore,
        { provide: FieldsApi, useValue: api },
        { provide: NotificationService, useValue: notifications },
        { provide: AuthService, useValue: auth },
      ],
    });
    return TestBed.inject(FieldsStore);
  }

  it('derives the infestation level from the latest scan', async () => {
    const store = setup(true);
    await store.loadFields();
    const [summary] = store.fieldSummaries();
    expect(summary.latestDensity).toBe(32);
    expect(summary.level).toBe('high');
    expect(summary.detectionCount).toBe(2);
    expect(summary.unverifiedCount).toBe(1);
  });

  it('loads all fields for an agronomist and only own fields for a farmer', async () => {
    await setup(true).loadFields();
    expect(api.getFields).toHaveBeenCalledWith(undefined);

    TestBed.resetTestingModule();
    await setup(false).loadFields();
    expect(api.getFields).toHaveBeenCalledWith('u2');
  });

  it('lets an agronomist verify a detection', async () => {
    const store = setup(true);
    await store.openField('f1');
    await store.verifyDetection(newScan);
    expect(api.verifyDetection).toHaveBeenCalledWith('d2');
    expect(store.selectedDetections().every((d) => d.verified)).toBe(true);
    expect(notifications.push).toHaveBeenCalledWith('Detection on North verified');
  });

  it('does not let a farmer verify detections', async () => {
    const store = setup(false);
    await store.openField('f1');
    await store.verifyDetection(newScan);
    expect(api.verifyDetection).not.toHaveBeenCalled();
  });

  it('opens a field and plans a treatment', async () => {
    const store = setup(true);
    await store.openField('f1');
    expect(store.selectedField()?.name).toBe('North');
    expect(store.selectedDetections().map((d) => d.id)).toEqual(['d2', 'd1']);

    await store.addTask({ title: 'Herbicide', priority: 'medium' });
    const state = store.tasks();
    expect(state.status === 'success' && state.data.map((t) => t.title)).toEqual([
      'Spray',
      'Herbicide',
    ]);
    expect(api.createTask).toHaveBeenCalledWith(
      'f1',
      { title: 'Herbicide', priority: 'medium' },
      agronomistUser,
    );
    expect(store.saving()).toBe(false);
  });

  it('suggests a treatment from the latest scan and turns it into a task', async () => {
    const store = setup(false);
    await store.openField('f1');

    // latest scan: 32 plants/m² of wild oat, threshold 5 → 6.4×
    const [suggestion] = store.suggestions();
    expect(suggestion.method.action).toBe('Cereal graminicide');
    expect(suggestion.ratio).toBe(6.4);
    expect(suggestion.priority).toBe('high');

    await store.planSuggestion(suggestion);
    expect(api.createTask).toHaveBeenCalledWith(
      'f1',
      expect.objectContaining({ title: 'Cereal graminicide: Wild oat', priority: 'high' }),
      farmerUser,
    );
    // already planned → no longer suggested
    expect(store.suggestions()).toEqual([]);
  });

  it('notifies the field owner when an agronomist plans a treatment', async () => {
    const store = setup(true);
    await store.openField('f1');
    await store.addTask({ title: 'Herbicide', priority: 'high' });
    expect(notifications.send).toHaveBeenCalledWith(
      'u2',
      'Agronomist Aigerim planned "Herbicide" on North',
    );
  });

  it('reports a completed treatment back to the agronomist who planned it', async () => {
    const store = setup(false);
    await store.openField('f1');
    await store.changeStatus(task, 'done');
    expect(notifications.send).toHaveBeenCalledWith(
      'u1',
      'Farmer Nurlan completed "Spray" on North',
    );
  });

  it('does not let a farmer delete a treatment planned by an agronomist', async () => {
    const store = setup(false);
    const own: TreatmentTask = { ...task, id: 't9', createdBy: farmerUser };
    expect(store.canDelete(task)).toBe(false);
    expect(store.canDelete(own)).toBe(true);

    await store.openField('f1');
    await store.deleteTask(task);
    expect(api.deleteTask).not.toHaveBeenCalled();
  });

  it('lets an agronomist delete any treatment', () => {
    expect(setup(true).canDelete(task)).toBe(true);
  });

  it('lets only farmers register fields', async () => {
    const agronomistStore = setup(true);
    expect(agronomistStore.canCreateFields()).toBe(false);
    await agronomistStore.loadFields();
    await agronomistStore.addField({ name: 'X', crop: 'wheat', areaHa: 10 });
    expect(api.createField).not.toHaveBeenCalled();

    TestBed.resetTestingModule();
    const farmerStore = setup(false);
    await farmerStore.loadFields();
    await farmerStore.addField({ name: 'New plot', crop: 'flax', areaHa: 40 });
    expect(api.createField).toHaveBeenCalledWith(
      { name: 'New plot', crop: 'flax', areaHa: 40 },
      'u2',
    );
  });

  it('switches to the error state when fields cannot be loaded', async () => {
    const store = setup(true);
    api.getFields.mockReturnValue(throwError(() => new Error('down')));
    await store.loadFields();
    expect(store.overview().status).toBe('error');
  });
});
