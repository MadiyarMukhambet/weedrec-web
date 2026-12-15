import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, forkJoin, of, switchMap } from 'rxjs';
import { FieldsApi } from '../data/fields.api';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/notifications/notification.service';
import { Field, NewField } from '../../../shared/models/field';
import { Weed } from '../../../shared/models/weed';
import { Detection } from '../../../shared/models/detection';
import { NewTreatmentTask, TaskStatus, TreatmentTask } from '../../../shared/models/treatment-task';
import { AsyncState, failure, loading, success } from '../../../shared/utils/async-state';
import {
  InfestationLevel,
  infestationLevel,
  latestDetection,
  totalDensity,
} from '../../../shared/utils/infestation';

/** Everything the field list needs, loaded together. */
export interface FieldsOverview {
  fields: Field[];
  detections: Detection[];
  weeds: Weed[];
}

/** A field with values derived from its detections. */
export interface FieldSummary extends Field {
  latestDensity: number | null;
  level: InfestationLevel;
  detectionCount: number;
  unverifiedCount: number;
}

/**
 * Business logic + state of the Fields feature.
 * Provided at the feature route level (not root), so it lives only while the user is in /fields.
 * Components read signals and call methods; they never change state directly.
 */
@Injectable()
export class FieldsStore {
  private readonly api = inject(FieldsApi);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  private readonly _overview = signal<AsyncState<FieldsOverview>>(loading());
  private readonly _tasks = signal<AsyncState<TreatmentTask[]>>(loading());
  private readonly _selectedFieldId = signal<string | null>(null);
  /** Number of write requests in flight (for a progress indicator). */
  private readonly _pending = signal(0);

  readonly overview = this._overview.asReadonly();
  readonly tasks = this._tasks.asReadonly();
  readonly saving = computed(() => this._pending() > 0);
  /** Only agronomists may confirm model results. */
  readonly canVerify = this.auth.isAgronomist;

  private readonly data = computed<FieldsOverview>(() => {
    const s = this._overview();
    return s.status === 'success' ? s.data : { fields: [], detections: [], weeds: [] };
  });

  readonly weedsById = computed(() => new Map(this.data().weeds.map((w) => [w.id, w])));

  readonly fieldSummaries = computed<FieldSummary[]>(() =>
    this.data().fields.map((field) => {
      const detections = this.data().detections.filter((d) => d.fieldId === field.id);
      const latest = latestDetection(detections);
      const latestDensity = latest ? totalDensity(latest) : null;
      return {
        ...field,
        latestDensity,
        level: infestationLevel(latestDensity),
        detectionCount: detections.length,
        unverifiedCount: detections.filter((d) => !d.verified).length,
      };
    }),
  );

  readonly selectedField = computed(
    () => this.fieldSummaries().find((f) => f.id === this._selectedFieldId()) ?? null,
  );

  /** Detections of the selected field, newest first. */
  readonly selectedDetections = computed(() =>
    this.data()
      .detections.filter((d) => d.fieldId === this._selectedFieldId())
      .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt)),
  );

  /** Agronomists see every field; farmers only their own. */
  async loadFields(): Promise<void> {
    const user = this.auth.currentUser();
    const ownerId = this.auth.isAgronomist() ? undefined : user?.id;

    this._overview.set(loading());
    try {
      const overview$ = this.api.getFields(ownerId).pipe(
        switchMap((fields) =>
          forkJoin({
            fields: of(fields),
            detections: fields.length ? this.api.getDetections(fields.map((f) => f.id)) : of([]),
            weeds: this.api.getWeeds(),
          }),
        ),
      );
      this._overview.set(success(await firstValueFrom(overview$)));
    } catch {
      this._overview.set(failure('Could not load fields'));
    }
  }

  async openField(fieldId: string): Promise<void> {
    this._selectedFieldId.set(fieldId);
    if (this._overview().status !== 'success') {
      await this.loadFields();
    }
    await this.loadTasks();
  }

  async addField(newField: NewField): Promise<void> {
    const ownerId = this.auth.currentUser()?.id;
    if (!ownerId) return;

    const created = await this.track(this.api.createField(newField, ownerId));
    this.updateOverview((o) => ({ ...o, fields: [...o.fields, created] }));
    this.notifications.push(`Field "${created.name}" added`);
  }

  async verifyDetection(detection: Detection): Promise<void> {
    // The UI hides the button for farmers; the store enforces the rule as well.
    if (!this.canVerify()) return;

    const updated = await this.track(this.api.verifyDetection(detection.id));
    this.updateOverview((o) => ({
      ...o,
      detections: o.detections.map((d) => (d.id === updated.id ? updated : d)),
    }));
    const field = this.data().fields.find((f) => f.id === detection.fieldId);
    this.notifications.push(`Detection on ${field?.name ?? 'field'} verified`);
  }

  async loadTasks(): Promise<void> {
    const fieldId = this._selectedFieldId();
    if (!fieldId) return;

    this._tasks.set(loading());
    try {
      this._tasks.set(success(await firstValueFrom(this.api.getTasks(fieldId))));
    } catch {
      this._tasks.set(failure('Could not load treatments'));
    }
  }

  async addTask(newTask: NewTreatmentTask): Promise<void> {
    const fieldId = this._selectedFieldId();
    if (!fieldId) return;

    const created = await this.track(this.api.createTask(fieldId, newTask));
    this.updateTaskList((tasks) => [...tasks, created]);
    this.notifications.push(`Treatment "${created.title}" planned`);
  }

  async changeStatus(task: TreatmentTask, status: TaskStatus): Promise<void> {
    const updated = await this.track(this.api.updateTask(task.id, { status }));
    this.updateTaskList((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t)));
    if (status === 'done') {
      this.notifications.push(`Treatment "${task.title}" completed`);
    }
  }

  async deleteTask(task: TreatmentTask): Promise<void> {
    await this.track(this.api.deleteTask(task.id));
    this.updateTaskList((tasks) => tasks.filter((t) => t.id !== task.id));
  }

  /** Runs a write request while counting it as pending. */
  private async track<T>(request: Observable<T>): Promise<T> {
    this._pending.update((n) => n + 1);
    try {
      return await firstValueFrom(request);
    } finally {
      this._pending.update((n) => n - 1);
    }
  }

  /** Immutable updates: always produce new objects so signals notice the change. */
  private updateOverview(fn: (o: FieldsOverview) => FieldsOverview): void {
    const state = this._overview();
    if (state.status === 'success') this._overview.set(success(fn(state.data)));
  }

  private updateTaskList(fn: (tasks: TreatmentTask[]) => TreatmentTask[]): void {
    const state = this._tasks();
    if (state.status === 'success') this._tasks.set(success(fn(state.data)));
  }
}
