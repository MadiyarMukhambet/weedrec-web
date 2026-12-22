import { Injectable, computed, debounced, inject, signal } from '@angular/core';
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
  summarize,
  toLogRows,
} from './log-rows';

const EMPTY: LogSource = { fields: [], detections: [], weeds: [] };
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
/** Pause in typing after which the table is filtered by the search text. */
export const SEARCH_DEBOUNCE_MS = 250;

/** Two queries are equal when every field is the same value (sort is replaced, never mutated). */
const sameFields = (a: LogQuery, b: LogQuery) =>
  (Object.keys(a) as (keyof LogQuery)[]).every((k) => a[k] === b[k]);

/**
 * State of the detection log: the loaded data, the current query and the hovered row.
 * Provided at the feature route level, so the query survives only while the user is in /log.
 */
@Injectable()
export class DetectionLogStore {
  private readonly api = inject(DetectionLogApi);
  private readonly auth = inject(AuthService);

  private readonly _source = signal<AsyncState<LogSource>>(loading());
  private readonly _query = signal<LogQuery>(DEFAULT_QUERY);
  private readonly _highlightedId = signal<string | null>(null);

  readonly source = this._source.asReadonly();
  readonly query = this._query.asReadonly();
  readonly highlightedId = this._highlightedId.asReadonly();

  // Derived state: computed() caches each value and recalculates it only when the signals it
  // reads change. A change detection pass (hover, typing...) just reads the cached value.

  private readonly data = computed(() => {
    const s = this._source();
    return s.status === 'success' ? s.data : EMPTY;
  });

  /** All table rows; rebuilt only when new data arrives, not when the query changes. */
  readonly rows = computed(() => toLogRows(this.data()));

  // The search box shows every keystroke at once (query().text), but the table is filtered only
  // when typing pauses: "wild" is one filter + re-render, not four.
  private readonly searchText = debounced(() => this._query().text, SEARCH_DEBOUNCE_MS);
  private readonly appliedQuery = computed<LogQuery>(
    () => ({ ...this._query(), text: this.searchText.value() }),
    { equal: sameFields }, // a keystroke alone must not count as a new query
  );

  readonly visibleRows = computed(() => applyQuery(this.rows(), this.appliedQuery()));
  readonly summary = computed(() => summarize(this.visibleRows()));
  /** Summed density per species over the visible rows (chart data). */
  readonly topSpecies = computed(() => speciesTotals(this.visibleRows()));
  readonly fields = computed(() => [...this.data().fields].sort(byName));
  readonly weeds = computed(() => [...this.data().weeds].sort(byName));

  private readonly rowsById = computed(() => new Map(this.rows().map((r) => [r.id, r])));
  readonly hoveredRow = computed<LogRow | null>(() => {
    const id = this._highlightedId();
    return id ? (this.rowsById().get(id) ?? null) : null;
  });

  /** Agronomists see every field; farmers only their own. */
  async load(): Promise<void> {
    const ownerId = this.auth.isAgronomist() ? undefined : this.auth.currentUser()?.id;
    this._source.set(loading());
    try {
      this._source.set(success(await firstValueFrom(this.api.load(ownerId))));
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
