import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { WeedsStore } from './weeds.store';
import { WeedsApi } from '../data/weeds.api';
import { Weed } from '../../../shared/models/weed';

describe('WeedsStore', () => {
  const base: Omit<Weed, 'id' | 'name' | 'latinName' | 'type' | 'identification'> = {
    lifecycle: 'annual',
    harmfulness: 'high',
    threshold: 5,
    control: [],
  };
  const weeds: Weed[] = [
    {
      ...base,
      id: 'oat',
      name: 'Wild oat',
      latinName: 'Avena fatua',
      type: 'monocot',
      identification: ['Long bent awns'],
    },
    {
      ...base,
      id: 'sow',
      name: 'Sow-thistle',
      latinName: 'Sonchus arvensis',
      type: 'dicot',
      identification: ['Milky sap'],
    },
    {
      ...base,
      id: 'cir',
      name: 'Creeping thistle',
      latinName: 'Cirsium arvense',
      type: 'dicot',
      identification: ['Spiny leaves'],
    },
  ];

  function setup(getWeeds: WeedsApi['getWeeds']) {
    TestBed.configureTestingModule({
      providers: [WeedsStore, { provide: WeedsApi, useValue: { getWeeds } }],
    });
    return TestBed.inject(WeedsStore);
  }

  it('filters by name, Latin name or identification feature', async () => {
    const store = setup(() => of(weeds));
    await store.load();

    store.setQuery('thistle');
    expect(store.filtered().map((w) => w.id)).toEqual(['sow', 'cir']);
    store.setQuery('AVENA');
    expect(store.filtered().map((w) => w.id)).toEqual(['oat']);
    store.setQuery('milky');
    expect(store.filtered().map((w) => w.id)).toEqual(['sow']);
  });

  it('combines the search with the type filter', async () => {
    const store = setup(() => of(weeds));
    await store.load();
    store.setType('monocot');
    expect(store.filtered().map((w) => w.id)).toEqual(['oat']);
    store.setQuery('thistle');
    expect(store.filtered()).toEqual([]);
  });

  it('loads the catalogue only once and selects a species', async () => {
    const getWeeds = vi.fn(() => of(weeds));
    const store = setup(getWeeds);
    await store.load();
    await store.open('cir');
    expect(store.selected()?.name).toBe('Creeping thistle');
    expect(getWeeds).toHaveBeenCalledTimes(1);
  });

  it('switches to the error state when loading fails', async () => {
    const store = setup(() => throwError(() => new Error('down')));
    await store.load();
    expect(store.weeds().status).toBe('error');
  });
});
