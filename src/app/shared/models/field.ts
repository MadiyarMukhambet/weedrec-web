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
