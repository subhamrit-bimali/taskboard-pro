import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

/**
 * Global error interceptor — converts HTTP errors to a consistent
 * Error object with a human-readable message field.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      let message = 'An unexpected error occurred';

      if (err.error?.error) {
        message = err.error.error;
      } else if (typeof err.error === 'string') {
        message = err.error;
      } else {
        switch (err.status) {
          case 400: message = 'Bad request'; break;
          case 403: message = 'You do not have permission'; break;
          case 404: message = 'Resource not found'; break;
          case 429: message = 'Too many requests — please slow down'; break;
          case 500: message = 'Server error — try again later'; break;
        }
      }

      return throwError(() => new Error(message));
    })
  );
};
