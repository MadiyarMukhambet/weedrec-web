import { CROP_GROUPS } from '../models/field';
import { Detection } from '../models/detection';
import { TaskPriority } from '../models/treatment-task';
import { ControlMethod, Weed } from '../models/weed';

/** A treatment the system proposes for one weed species on one field. */
export interface TreatmentSuggestion {
  weed: Weed;
  density: number;
  /** How many times the economic threshold is exceeded. */
  ratio: number;
  method: ControlMethod;
  priority: TaskPriority;
}

/**
 * Picks the best control method for a crop: chemical methods first, and only those that
 * are safe for the crop group (a grass herbicide must never be suggested for wheat).
 */
export function pickMethod(weed: Weed, crop: string): ControlMethod | null {
  const group = CROP_GROUPS[crop];
  const suitable = weed.control.filter((m) => !m.cropGroup || m.cropGroup === group);
  return suitable.find((m) => m.kind === 'chemical') ?? suitable[0] ?? null;
}

/**
 * Rule-based decision support: every species whose density is at or above its economic
 * threshold gets a treatment suggestion. Most urgent (highest threshold ratio) first.
 */
export function suggestTreatments(
  detection: Pick<Detection, 'weeds'>,
  weeds: Map<string, Weed>,
  crop: string,
): TreatmentSuggestion[] {
  const suggestions: TreatmentSuggestion[] = [];
  for (const detected of detection.weeds) {
    const weed = weeds.get(detected.weedId);
    if (!weed || detected.density < weed.threshold) continue;

    const method = pickMethod(weed, crop);
    if (!method) continue;

    const ratio = Math.round((detected.density / weed.threshold) * 10) / 10;
    suggestions.push({
      weed,
      density: detected.density,
      ratio,
      method,
      priority: ratio >= 3 ? 'high' : 'medium',
    });
  }
  return suggestions.sort((a, b) => b.ratio - a.ratio);
}
