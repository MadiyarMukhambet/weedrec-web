import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

/**
 * Global HTTP error handling: shows a message to the user and re-throws the error
 * so that the calling store can switch to its 'error' state.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const message =
        err.status === 0
          ? 'Server unavailable. Is `npm run api` running?'
          : `Error ${err.status}: ${err.statusText}`;
      snackBar.open(message, 'OK', { duration: 4000 });
      return throwError(() => err);
    }),
  );
};
