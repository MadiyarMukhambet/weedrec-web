/** A signed-in user as the rest of the app sees it (no password). */
export interface User {
  id: string;
  name: string;
  email: string;
  /** Agronomists see all fields, verify model detections and manage users; farmers see their own fields. */
  role: 'agronomist' | 'farmer';
  farmName?: string;
  region?: string;
}
