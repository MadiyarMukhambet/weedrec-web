import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { DetectionLogApi } from '../data/detection-log.api';
import { AuthService } from '../../../core/auth/auth.service';
import { AsyncState, failure, loading, success } from '../../../shared/utils/async-state';
import {
  DEFAULT_QUERY,
  LogQuery,
  LogRow,
  LogSortKey,
  LogSource,
  applyQuery,
  speciesTotals,
  toLogRows,
} from './log-rows';

/**
 * State of the detection log: the loaded data, the current query and the hovered row.
 * Provided at the feature route level, so the query survives only while the user is in /log.
 */
@Injectable()
export class DetectionLogStore {
  private readonly api = inject(DetectionLogApi);
  private readonly auth = inject(AuthService);

  private readonly _source = signal<AsyncState<LogSource>>(loading());
  private readonly _rows = signal<LogRow[]>([]);
  private readonly _query = signal<LogQuery>(DEFAULT_QUERY);
  private readonly _highlightedId = signal<string | null>(null);

  readonly source = this._source.asReadonly();
  readonly query = this._query.asReadonly();
  readonly highlightedId = this._highlightedId.asReadonly();
  /** All table rows, built once when the data arrives. */
  readonly rows = this._rows.asReadonly();

  /** Summed density per species over the rows that match the query (chart data). */
  readonly topSpecies = computed(() => speciesTotals(applyQuery(this._rows(), this._query())));

  /** Agronomists see every field; farmers only their own. */
  async load(): Promise<void> {
    const ownerId = this.auth.isAgronomist() ? undefined : this.auth.currentUser()?.id;
    this._source.set(loading());
    try {
      const data = await firstValueFrom(this.api.load(ownerId));
      // PERF-BASELINE: derived state copied into a second signal by hand
      this._rows.set(toLogRows(data));
      this._source.set(success(data));
    } catch {
      this._source.set(failure('Could not load detection log'));
    }
  }

  setText(text: string): void {
    this._query.update((q) => ({ ...q, text }));
  }

  setFilter(patch: Partial<Omit<LogQuery, 'sort'>>): void {
    this._query.update((q) => ({ ...q, ...patch }));
  }

  /** Clicking the sorted column flips the direction; a new column starts descending. */
  toggleSort(key: LogSortKey): void {
    this._query.update((q) => ({
      ...q,
      sort:
        q.sort.key === key
          ? { key, dir: q.sort.dir === 'desc' ? 'asc' : 'desc' }
          : { key, dir: 'desc' },
    }));
  }

  highlight(id: string | null): void {
    this._highlightedId.set(id);
  }
}
