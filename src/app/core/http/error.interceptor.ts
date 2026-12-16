import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

/**
 * Global HTTP error handling: shows a message to the user and re-throws the error
 * so that the calling store can switch to its 'error' state.
 * The snack bar is imported lazily: it is only needed when a request fails,
 * so it does not have to be part of the initial bundle.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const injector = inject(Injector);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const message =
        err.status === 0
          ? 'Server unavailable. Is `npm run api` running?'
          : `Error ${err.status}: ${err.statusText}`;
      import('@angular/material/snack-bar').then(({ MatSnackBar }) =>
        injector.get(MatSnackBar).open(message, 'OK', { duration: 4000 }),
      );
      return throwError(() => err);
    }),
  );
};
