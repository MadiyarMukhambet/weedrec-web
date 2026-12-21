import { Detection } from '../models/detection';

export type InfestationLevel = 'none' | 'low' | 'medium' | 'high';

/** Thresholds in plants per m² (total of all species on one image). */
export const INFESTATION_THRESHOLDS = { medium: 10, high: 30 };

/** Total weed density of one detection, plants per m². */
export function totalDensity(detection: Pick<Detection, 'weeds'>): number {
  return Math.round(detection.weeds.reduce((sum, w) => sum + w.density, 0) * 10) / 10;
}

export function infestationLevel(density: number | null): InfestationLevel {
  if (density === null) return 'none';
  if (density >= INFESTATION_THRESHOLDS.high) return 'high';
  if (density >= INFESTATION_THRESHOLDS.medium) return 'medium';
  return 'low';
}

/** The most recent detection of a list (ISO timestamps sort as strings). */
export function latestDetection<T extends Pick<Detection, 'detectedAt'>>(
  detections: T[],
): T | null {
  return detections.reduce<T | null>(
    (latest, d) => (!latest || d.detectedAt > latest.detectedAt ? d : latest),
    null,
  );
}

/** Items grouped by their field, in one pass over the list. */
export function groupByField<T extends { fieldId: string }>(items: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(item.fieldId);
    if (group) group.push(item);
    else groups.set(item.fieldId, [item]);
  }
  return groups;
}
