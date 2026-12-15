/** Weed species the computer-vision model can recognise. */
export interface Weed {
  id: string;
  name: string;
  latinName: string;
  type: 'monocot' | 'dicot';
  lifecycle: 'annual' | 'perennial';
}
