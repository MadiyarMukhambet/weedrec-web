import { CropGroup } from './weed';

/** An agricultural field monitored by the weed-recognition model. */
export interface Field {
  id: string;
  name: string;
  crop: string;
  areaHa: number;
  ownerId: string;
}

/** Fields the user fills in when creating a field. */
export type NewField = Pick<Field, 'name' | 'crop' | 'areaHa'>;

export const CROPS = ['wheat', 'barley', 'sunflower', 'rapeseed', 'corn', 'flax'];

/** Grain crops are grasses: grass herbicides would damage them, broadleaf herbicides would not. */
export const CROP_GROUPS: Record<string, CropGroup> = {
  wheat: 'grain',
  barley: 'grain',
  corn: 'grain',
  sunflower: 'broadleaf',
  rapeseed: 'broadleaf',
  flax: 'broadleaf',
};
