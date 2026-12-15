import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

/**
 * Attaches an Authorization header to every request while a user is signed in.
 * The mock API ignores it; a real backend would validate a JWT here.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const user = inject(AuthService).currentUser();
  if (!user) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer mock-token-${user.id}` } }));
};
