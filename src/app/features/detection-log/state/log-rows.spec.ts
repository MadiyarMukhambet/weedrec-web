import {
  DEFAULT_QUERY,
  LogQuery,
  LogRow,
  LogSource,
  applyQuery,
  filterRows,
  sortRows,
  speciesTotals,
  summarize,
  toLogRows,
} from './log-rows';
import { Weed } from '../../../shared/models/weed';

describe('detection log rows', () => {
  const ref: Pick<Weed, 'lifecycle' | 'harmfulness' | 'identification' | 'control'> = {
    lifecycle: 'annual',
    harmfulness: 'high',
    identification: [],
    control: [],
  };
  const src: LogSource = {
    fields: [
      { id: 'f1', name: 'North', crop: 'wheat', areaHa: 100, ownerId: 'u2' },
      { id: 'f2', name: 'River side', crop: 'barley', areaHa: 50, ownerId: 'u3' },
    ],
    weeds: [
      {
        ...ref,
        id: 'oat',
        name: 'Wild oat',
        latinName: 'Avena fatua',
        type: 'monocot',
        threshold: 5,
      },
      {
        ...ref,
        id: 'thistle',
        name: 'Creeping thistle',
        latinName: 'Cirsium arvense',
        type: 'dicot',
        threshold: 10,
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
          { weedId: 'oat', confidence: 0.9, density: 9.5 },
          { weedId: 'thistle', confidence: 0.8, density: 2 },
        ],
      },
      {
        id: 'd2',
        fieldId: 'f1',
        detectedAt: '2026-07-01T10:00:00Z',
        modelVersion: 'v1',
        verified: false,
        weeds: [
          { weedId: 'oat', confidence: 0.7, density: 16.2 },
          { weedId: 'ghost', confidence: 0.6, density: 3 },
        ],
      },
      {
        id: 'd3',
        fieldId: 'f2',
        detectedAt: '2026-08-01T10:00:00Z',
        modelVersion: 'v1',
        verified: true,
        weeds: [
          { weedId: 'thistle', confidence: 0.95, density: 12 },
          { weedId: 'oat', confidence: 0.5, density: 1 },
        ],
      },
    ],
  };
  const rows = toLogRows(src);
  const q = (patch: Partial<LogQuery>): LogQuery => ({ ...DEFAULT_QUERY, ...patch });
  const ids = (list: LogRow[]) => list.map((r) => r.id);

  describe('toLogRows', () => {
    it('makes one row per species on each scan', () => {
      expect(rows.length).toBe(6);
    });

    it('fills field and species names', () => {
      const row = rows.find((r) => r.id === 'd1:oat')!;
      expect(row).toMatchObject({
        detectionId: 'd1',
        fieldId: 'f1',
        fieldName: 'North',
        crop: 'wheat',
        weedName: 'Wild oat',
        latinName: 'Avena fatua',
        confidence: 0.9,
        density: 9.5,
        threshold: 5,
        aboveThreshold: true,
        verified: true,
      });
    });

    it('marks density below the economic threshold', () => {
      expect(rows.find((r) => r.id === 'd1:thistle')!.aboveThreshold).toBe(false);
    });

    it('keeps a species missing from the catalogue, named by its id', () => {
      const row = rows.find((r) => r.id === 'd2:ghost')!;
      expect(row.weedName).toBe('ghost');
      expect(row.latinName).toBe('');
      expect(row.threshold).toBeNull();
      expect(row.aboveThreshold).toBe(false);
    });
  });

  describe('filterRows', () => {
    it('returns every row for the default query', () => {
      expect(filterRows(rows, DEFAULT_QUERY).length).toBe(6);
    });

    it('searches species names ignoring case', () => {
      expect(ids(filterRows(rows, q({ text: 'WILD' })))).toEqual(['d1:oat', 'd2:oat', 'd3:oat']);
    });

    it('searches latin names', () => {
      expect(ids(filterRows(rows, q({ text: 'cirsium' })))).toEqual(['d1:thistle', 'd3:thistle']);
    });

    it('searches field names', () => {
      expect(filterRows(rows, q({ text: 'river' })).every((r) => r.fieldId === 'f2')).toBe(true);
    });

    it('filters by field', () => {
      expect(filterRows(rows, q({ fieldId: 'f2' })).length).toBe(2);
    });

    it('filters by species', () => {
      expect(filterRows(rows, q({ weedId: 'thistle' })).length).toBe(2);
    });

    it('keeps only rows above the threshold', () => {
      expect(ids(filterRows(rows, q({ onlyAboveThreshold: true })))).toEqual([
        'd1:oat',
        'd2:oat',
        'd3:thistle',
      ]);
    });

    it('keeps only unverified rows', () => {
      expect(ids(filterRows(rows, q({ onlyUnverified: true })))).toEqual(['d2:oat', 'd2:ghost']);
    });
  });

  describe('sortRows', () => {
    it('sorts numbers as numbers, ascending', () => {
      const sorted = sortRows(rows, { key: 'density', dir: 'asc' });
      expect(sorted.map((r) => r.density)).toEqual([1, 2, 3, 9.5, 12, 16.2]);
    });

    it('sorts descending', () => {
      const sorted = sortRows(rows, { key: 'confidence', dir: 'desc' });
      expect(sorted.map((r) => r.confidence)).toEqual([0.95, 0.9, 0.8, 0.7, 0.6, 0.5]);
    });

    it('sorts text columns', () => {
      const sorted = sortRows(rows, { key: 'fieldName', dir: 'asc' });
      expect(sorted[sorted.length - 1].fieldName).toBe('River side');
    });

    it('does not change the input array', () => {
      const copy = [...rows];
      sortRows(rows, { key: 'density', dir: 'asc' });
      expect(rows).toEqual(copy);
    });
  });

  it('applyQuery filters and then sorts (default: newest first)', () => {
    const result = applyQuery(rows, q({ text: 'oat' }));
    expect(result.map((r) => r.detectionId)).toEqual(['d3', 'd2', 'd1']);
  });

  describe('summarize', () => {
    it('returns zeros for an empty list', () => {
      expect(summarize([])).toEqual({ rows: 0, scans: 0, avgConfidence: 0, aboveThreshold: 0 });
    });

    it('counts rows, distinct scans and rows above the threshold', () => {
      expect(summarize(rows)).toEqual({
        rows: 6,
        scans: 3,
        avgConfidence: 0.74,
        aboveThreshold: 3,
      });
    });
  });

  describe('speciesTotals', () => {
    it('sums density per species, largest first', () => {
      expect(speciesTotals(rows).map((i) => [i.label, i.value])).toEqual([
        ['Wild oat', 26.7],
        ['Creeping thistle', 14],
        ['ghost', 3],
      ]);
    });

    it('returns at most 8 species', () => {
      const many = Array.from({ length: 12 }, (_, i) => ({
        ...rows[0],
        weedId: `w${i}`,
        weedName: `W${i}`,
      }));
      expect(speciesTotals(many).length).toBe(8);
    });
  });
});
