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
  groupByField,
  infestationLevel,
  latestDetection,
  totalDensity,
} from '../../../shared/utils/infestation';
import { TreatmentSuggestion, suggestTreatments } from '../../../shared/utils/recommendation';
import { toIsoDate } from '../../../shared/utils/due-date';

/** Days between a suggestion and the proposed treatment deadline. */
const SUGGESTED_DUE_IN_DAYS = 5;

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
  /** Fields belong to farms: farmers register them, the agronomist only advises. */
  readonly canCreateFields = computed(() => !this.auth.isAgronomist());

  /**
   * The agronomist decides, the farmer executes: a farmer can move any treatment on the board
   * but cannot delete one that was planned by an agronomist.
   */
  canDelete(task: TreatmentTask): boolean {
    return this.auth.isAgronomist() || task.createdBy.role !== 'agronomist';
  }

  private readonly data = computed<FieldsOverview>(() => {
    const s = this._overview();
    return s.status === 'success' ? s.data : { fields: [], detections: [], weeds: [] };
  });

  readonly weedsById = computed(() => new Map(this.data().weeds.map((w) => [w.id, w])));

  /** Detections of every field, grouped once (instead of filtering the list per field). */
  private readonly detectionsByField = computed(() => groupByField(this.data().detections));

  readonly fieldSummaries = computed<FieldSummary[]>(() =>
    this.data().fields.map((field) => {
      const detections = this.detectionsByField().get(field.id) ?? [];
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
    [...(this.detectionsByField().get(this._selectedFieldId() ?? '') ?? [])].sort((a, b) =>
      b.detectedAt.localeCompare(a.detectedAt),
    ),
  );

  /**
   * Decision support: treatments proposed from the LATEST scan of the selected field.
   * Species already covered by an open treatment task are not suggested again.
   */
  readonly suggestions = computed<TreatmentSuggestion[]>(() => {
    const field = this.selectedField();
    const latest = latestDetection(this.selectedDetections());
    if (!field || !latest) return [];

    const tasks = this._tasks();
    const openTitles =
      tasks.status === 'success'
        ? tasks.data.filter((t) => t.status !== 'done').map((t) => t.title)
        : [];
    return suggestTreatments(latest, this.weedsById(), field.crop).filter(
      (s) => !openTitles.includes(suggestionTitle(s)),
    );
  });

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
    if (!ownerId || !this.canCreateFields()) return;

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
    const field = this.fieldById(detection.fieldId);
    this.notifications.push(`Detection on ${field?.name ?? 'field'} verified`);
    if (field) {
      this.notifications.send(
        field.ownerId,
        `${this.actor()} verified the latest scan of ${field.name}`,
      );
    }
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
    const user = this.auth.currentUser();
    if (!fieldId || !user) return;

    const createdBy = { id: user.id, name: user.name, role: user.role };
    const created = await this.track(this.api.createTask(fieldId, newTask, createdBy));
    this.updateTaskList((tasks) => [...tasks, created]);
    this.notifications.push(`Treatment "${created.title}" planned`);

    const field = this.fieldById(fieldId);
    if (field) {
      this.notifications.send(
        field.ownerId,
        `${this.actor()} planned "${created.title}" on ${field.name}`,
      );
    }
  }

  /** Turns a suggestion into a real treatment task with a deadline. */
  async planSuggestion(suggestion: TreatmentSuggestion): Promise<void> {
    const due = new Date();
    due.setDate(due.getDate() + SUGGESTED_DUE_IN_DAYS);
    await this.addTask({
      title: suggestionTitle(suggestion),
      priority: suggestion.priority,
      dueDate: toIsoDate(due),
    });
  }

  async changeStatus(task: TreatmentTask, status: TaskStatus): Promise<void> {
    const updated = await this.track(this.api.updateTask(task.id, { status }));
    this.updateTaskList((tasks) => tasks.map((t) => (t.id === updated.id ? updated : t)));
    if (status === 'done') {
      this.notifications.push(`Treatment "${task.title}" completed`);
      const field = this.fieldById(task.fieldId);
      // Report back to whoever planned it (e.g. the agronomist)
      this.notifications.send(
        task.createdBy.id,
        `${this.actor()} completed "${task.title}"${field ? ' on ' + field.name : ''}`,
      );
    }
  }

  async deleteTask(task: TreatmentTask): Promise<void> {
    // The UI hides the button; the store enforces the rule as well.
    if (!this.canDelete(task)) return;
    await this.track(this.api.deleteTask(task.id));
    this.updateTaskList((tasks) => tasks.filter((t) => t.id !== task.id));
  }

  private fieldById(id: string): Field | undefined {
    return this.data().fields.find((f) => f.id === id);
  }

  /** "Agronomist Aigerim Seitkali" — used in messages to other users. */
  private actor(): string {
    const user = this.auth.currentUser();
    if (!user) return 'Someone';
    return `${user.role === 'agronomist' ? 'Agronomist' : 'Farmer'} ${user.name}`;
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

/** Task title for a suggestion, e.g. "Graminicide spray: Wild oat". */
export function suggestionTitle(s: TreatmentSuggestion): string {
  return `${s.method.action}: ${s.weed.name}`;
}
