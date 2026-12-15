/** One weed species found on an image. */
export interface DetectedWeed {
  weedId: string;
  /** Model confidence, 0..1. */
  confidence: number;
  /** Plants per m². */
  density: number;
}

/** Result of running the recognition model on one field image. */
export interface Detection {
  id: string;
  fieldId: string;
  detectedAt: string;
  modelVersion: string;
  weeds: DetectedWeed[];
  /** Set by an agronomist after checking the model output. */
  verified: boolean;
}
