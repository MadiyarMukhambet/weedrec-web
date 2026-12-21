import { Field } from '../../../shared/models/field';
import { Weed } from '../../../shared/models/weed';
import { Detection } from '../../../shared/models/detection';
import { BarChartItem } from '../../../shared/ui/bar-chart';

/**
 * Pure functions of the detection log: they turn model results into table rows,
 * filter, sort and summarise them. No Angular here, so the same logic is used by the
 * baseline and the optimised UI and is covered by plain unit tests.
 */

/** Everything the log is built from. */
export interface LogSource {
  fields: Field[];
  detections: Detection[];
  weeds: Weed[];
}

/** One species found on one scan. */
export interface LogRow {
  /** `${detectionId}:${weedId}` — unique and stable across reloads. */
  id: string;
  detectionId: string;
  fieldId: string;
  fieldName: string;
  crop: string;
  detectedAt: string;
  weedId: string;
  weedName: string;
  latinName: string;
  confidence: number;
  density: number;
  /** Economic threshold of the species, plants/m²; null if the species is not in the catalogue. */
  threshold: number | null;
  aboveThreshold: boolean;
  verified: boolean;
}

export type LogSortKey = 'detectedAt' | 'fieldName' | 'weedName' | 'confidence' | 'density';

export interface LogSort {
  key: LogSortKey;
  dir: 'asc' | 'desc';
}

export interface LogQuery {
  text: string;
  fieldId: string | null;
  weedId: string | null;
  onlyAboveThreshold: boolean;
  onlyUnverified: boolean;
  sort: LogSort;
}

export const DEFAULT_QUERY: LogQuery = {
  text: '',
  fieldId: null,
  weedId: null,
  onlyAboveThreshold: false,
  onlyUnverified: false,
  sort: { key: 'detectedAt', dir: 'desc' },
};

export interface LogSummary {
  rows: number;
  scans: number;
  avgConfidence: number;
  aboveThreshold: number;
}

const TOP_SPECIES = 8;

export function toLogRows(src: LogSource): LogRow[] {
  // Index the catalogues once: O(1) lookups instead of a linear search per row.
  const fields = new Map(src.fields.map((f) => [f.id, f]));
  const weeds = new Map(src.weeds.map((w) => [w.id, w]));
  const rows: LogRow[] = [];
  for (const d of src.detections) {
    const field = fields.get(d.fieldId);
    for (const w of d.weeds) {
      const weed = weeds.get(w.weedId);
      const threshold = weed?.threshold ?? null;
      rows.push({
        id: `${d.id}:${w.weedId}`,
        detectionId: d.id,
        fieldId: d.fieldId,
        fieldName: field?.name ?? d.fieldId,
        crop: field?.crop ?? '',
        detectedAt: d.detectedAt,
        weedId: w.weedId,
        weedName: weed?.name ?? w.weedId,
        latinName: weed?.latinName ?? '',
        confidence: w.confidence,
        density: w.density,
        threshold,
        aboveThreshold: threshold !== null && w.density >= threshold,
        verified: d.verified,
      });
    }
  }
  return rows;
}

export function filterRows(rows: LogRow[], q: LogQuery): LogRow[] {
  const text = q.text.trim().toLowerCase();
  return rows.filter(
    (r) =>
      (!text ||
        r.weedName.toLowerCase().includes(text) ||
        r.latinName.toLowerCase().includes(text) ||
        r.fieldName.toLowerCase().includes(text)) &&
      (!q.fieldId || r.fieldId === q.fieldId) &&
      (!q.weedId || r.weedId === q.weedId) &&
      (!q.onlyAboveThreshold || r.aboveThreshold) &&
      (!q.onlyUnverified || !r.verified),
  );
}

/** Returns a new sorted array; the input is not changed. */
export function sortRows(rows: LogRow[], sort: LogSort): LogRow[] {
  const sign = sort.dir === 'asc' ? 1 : -1;
  const { key } = sort;
  return [...rows].sort((a, b) => {
    const x = a[key];
    const y = b[key];
    const order = typeof x === 'number' ? x - (y as number) : String(x).localeCompare(String(y));
    return order * sign;
  });
}

export function applyQuery(rows: LogRow[], q: LogQuery): LogRow[] {
  return sortRows(filterRows(rows, q), q.sort);
}

export function summarize(rows: LogRow[]): LogSummary {
  if (rows.length === 0) return { rows: 0, scans: 0, avgConfidence: 0, aboveThreshold: 0 };
  const confidence = rows.reduce((sum, r) => sum + r.confidence, 0) / rows.length;
  return {
    rows: rows.length,
    scans: new Set(rows.map((r) => r.detectionId)).size,
    avgConfidence: Math.round(confidence * 100) / 100,
    aboveThreshold: rows.filter((r) => r.aboveThreshold).length,
  };
}

/** Summed density per species, largest first, top 8 — for the "Top species" chart. */
export function speciesTotals(rows: LogRow[]): BarChartItem[] {
  const totals = new Map<string, { label: string; value: number }>();
  for (const r of rows) {
    const item = totals.get(r.weedId) ?? { label: r.weedName, value: 0 };
    item.value += r.density;
    totals.set(r.weedId, item);
  }
  return [...totals.values()]
    .sort((a, b) => b.value - a.value)
    .slice(0, TOP_SPECIES)
    .map((t) => ({
      label: t.label,
      value: Math.round(t.value * 10) / 10,
      color: 'var(--mat-sys-primary)',
    }));
}
