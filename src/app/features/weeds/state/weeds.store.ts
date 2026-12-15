import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { WeedsApi } from '../data/weeds.api';
import { Weed } from '../../../shared/models/weed';
import { AsyncState, failure, loading, success } from '../../../shared/utils/async-state';

export type WeedTypeFilter = 'all' | Weed['type'];

/**
 * State of the Weed guide: the catalogue plus the user's search and filter.
 * The visible list is a computed() signal, so it updates on every keystroke without extra code.
 */
@Injectable()
export class WeedsStore {
  private readonly api = inject(WeedsApi);

  private readonly _weeds = signal<AsyncState<Weed[]>>(loading());
  private readonly _query = signal('');
  private readonly _type = signal<WeedTypeFilter>('all');
  private readonly _selectedId = signal<string | null>(null);

  readonly weeds = this._weeds.asReadonly();
  readonly query = this._query.asReadonly();
  readonly type = this._type.asReadonly();

  private readonly all = computed(() => {
    const s = this._weeds();
    return s.status === 'success' ? s.data : [];
  });

  /** Search by common or Latin name, or by an identification feature ("spiny", "milky sap"). */
  readonly filtered = computed(() => {
    const q = this._query().trim().toLowerCase();
    const type = this._type();
    return this.all().filter(
      (w) =>
        (type === 'all' || w.type === type) &&
        (!q ||
          w.name.toLowerCase().includes(q) ||
          w.latinName.toLowerCase().includes(q) ||
          w.identification.some((f) => f.toLowerCase().includes(q))),
    );
  });

  readonly selected = computed(() => this.all().find((w) => w.id === this._selectedId()) ?? null);

  setQuery(query: string): void {
    this._query.set(query);
  }

  setType(type: WeedTypeFilter): void {
    this._type.set(type);
  }

  async load(): Promise<void> {
    if (this._weeds().status === 'success') return; // reference data: load once per feature visit
    this._weeds.set(loading());
    try {
      this._weeds.set(success(await firstValueFrom(this.api.getWeeds())));
    } catch {
      this._weeds.set(failure('Could not load the weed guide'));
    }
  }

  async open(id: string): Promise<void> {
    this._selectedId.set(id);
    await this.load();
  }
}
