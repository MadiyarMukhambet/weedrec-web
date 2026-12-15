/** Groups of crops that need different herbicides (grass vs broadleaf crops). */
export type CropGroup = 'grain' | 'broadleaf';

/** One way to control a weed species. */
export interface ControlMethod {
  kind: 'chemical' | 'mechanical' | 'agronomic';
  /** Short name used as the treatment task title, e.g. "Graminicide spray". */
  action: string;
  details: string;
  timing: string;
  /** Only suitable for this crop group; undefined = any crop. */
  cropGroup?: CropGroup;
}

/** Weed species the computer-vision model can recognise, with reference information. */
export interface Weed {
  id: string;
  name: string;
  latinName: string;
  type: 'monocot' | 'dicot';
  lifecycle: 'annual' | 'perennial';
  harmfulness: 'low' | 'medium' | 'high';
  /** Economic threshold, plants per m²: above it a treatment pays off. */
  threshold: number;
  /** Key features that help to recognise the species in the field. */
  identification: string[];
  control: ControlMethod[];
}
