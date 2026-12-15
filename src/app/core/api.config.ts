import { InjectionToken } from '@angular/core';

/**
 * REST API base URL. Injected via DI instead of being hardcoded in services,
 * so another environment (or a test) only needs to override this one provider.
 */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000',
});
