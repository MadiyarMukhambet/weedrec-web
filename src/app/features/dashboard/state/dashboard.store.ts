import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { DashboardApi, DashboardData } from '../data/dashboard.api';
import { AuthService } from '../../../core/auth/auth.service';
import { BarChartItem } from '../../../shared/ui/bar-chart';
import { AsyncState, failure, loading, success } from '../../../shared/utils/async-state';
import { DueStatus, dueStatus, todayIso } from '../../../shared/utils/due-date';
import {
  InfestationLevel,
  groupByField,
  infestationLevel,
  latestDetection,
  totalDensity,
} from '../../../shared/utils/infestation';

export interface Deadline {
  taskId: string;
  title: string;
  fieldId: string;
  fieldName: string;
  dueDate: string;
  status: DueStatus;
}

const LEVEL_COLORS: Record<InfestationLevel, string> = {
  none: 'var(--mat-sys-outline)',
  low: 'var(--mat-sys-primary)',
  medium: 'var(--mat-sys-tertiary)',
  high: 'var(--mat-sys-error)',
};

/** Rounds to one decimal place. */
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Dashboard state. Raw data is loaded once; every statistic is a computed() signal
 * derived from it, so the numbers can never get out of sync with the data.
 * Infestation figures use the LATEST scan of each field (the current situation).
 */
@Injectable()
export class DashboardStore {
  private readonly api = inject(DashboardApi);
  private readonly auth = inject(AuthService);

  private readonly _state = signal<AsyncState<DashboardData>>(loading());
  readonly state = this._state.asReadonly();

  private readonly data = computed<DashboardData>(() => {
    const s = this._state();
    return s.status === 'success' ? s.data : { fields: [], detections: [], weeds: [], tasks: [] };
  });

  /** Current date; a signal so tests can set a fixed day. */
  readonly today = signal(todayIso());

  /** Latest detection of every field that has been scanned. */
  private readonly latestScans = computed(() => {
    const byField = groupByField(this.data().detections);
    return this.data()
      .fields.map((field) => ({ field, scan: latestDetection(byField.get(field.id) ?? []) }))
      .filter((x) => x.scan !== null);
  });

  readonly fieldCount = computed(() => this.data().fields.length);
  readonly totalArea = computed(() => round1(this.data().fields.reduce((s, f) => s + f.areaHa, 0)));
  readonly scanCount = computed(() => this.data().detections.length);
  readonly unverifiedCount = computed(
    () => this.data().detections.filter((d) => !d.verified).length,
  );

  readonly avgDensity = computed(() => {
    const scans = this.latestScans();
    if (scans.length === 0) return 0;
    return round1(scans.reduce((s, x) => s + totalDensity(x.scan!), 0) / scans.length);
  });

  readonly highInfestationFields = computed(
    () =>
      this.latestScans().filter((x) => infestationLevel(totalDensity(x.scan!)) === 'high').length,
  );

  readonly overdueTasks = computed(
    () => this.data().tasks.filter((t) => dueStatus(t, this.today()) === 'overdue').length,
  );

  /** Latest weed density of every field, densest first, coloured by infestation level. */
  readonly infestationByField = computed<BarChartItem[]>(() =>
    this.latestScans()
      .map(({ field, scan }) => {
        const density = totalDensity(scan!);
        return {
          label: field.name,
          value: density,
          color: LEVEL_COLORS[infestationLevel(density)],
        };
      })
      .sort((a, b) => b.value - a.value),
  );

  /** Most widespread species: summed density over the latest scans, top 6. */
  readonly speciesDistribution = computed<BarChartItem[]>(() => {
    const names = new Map(this.data().weeds.map((w) => [w.id, w.name]));
    const totals = new Map<string, number>();
    for (const { scan } of this.latestScans()) {
      for (const w of scan!.weeds) {
        totals.set(w.weedId, (totals.get(w.weedId) ?? 0) + w.density);
      }
    }
    return [...totals]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, value]) => ({
        label: names.get(id) ?? id,
        value: round1(value),
        color: 'var(--mat-sys-primary)',
      }));
  });

  /** Open treatments with a deadline, nearest first (overdue ones come first naturally). */
  readonly deadlines = computed<Deadline[]>(() => {
    const fieldNames = new Map(this.data().fields.map((f) => [f.id, f.name]));
    return this.data()
      .tasks.filter((t) => t.dueDate && t.status !== 'done')
      .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
      .slice(0, 5)
      .map((t) => ({
        taskId: t.id,
        title: t.title,
        fieldId: t.fieldId,
        fieldName: fieldNames.get(t.fieldId) ?? 'Unknown field',
        dueDate: t.dueDate!,
        status: dueStatus(t, this.today()),
      }));
  });

  /** Agronomists see every field; farmers only their own. */
  async load(): Promise<void> {
    const ownerId = this.auth.isAgronomist() ? undefined : this.auth.currentUser()?.id;
    this._state.set(loading());
    try {
      this._state.set(success(await firstValueFrom(this.api.load(ownerId))));
    } catch {
      this._state.set(failure('Could not load dashboard data'));
    }
  }
}
