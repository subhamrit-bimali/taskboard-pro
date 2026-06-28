import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

let isRefreshing = false;

/**
 * Attaches the JWT access token to every outgoing API request.
 * On 401, attempts a silent token refresh once, then retries the
 * original request with the new token. If the refresh also fails,
 * the user is logged out.
 *
 * This is a functional interceptor (Angular 17 style — no class needed).
 */
export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const authSvc = inject(AuthService);
  const token   = authSvc.accessToken;

  const withAuth = (r: HttpRequest<unknown>, t: string) =>
    r.clone({ setHeaders: { Authorization: `Bearer ${t}` } });

  const outgoing = token ? withAuth(req, token) : req;

  return next(outgoing).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || isRefreshing) {
        return throwError(() => err);
      }

      isRefreshing = true;
      return authSvc.refreshTokens().pipe(
        switchMap(res => {
          isRefreshing = false;
          return next(withAuth(req, (res as any).data.access_token));
        }),
        catchError(refreshErr => {
          isRefreshing = false;
          // refresh also failed → force logout
          authSvc.logout().subscribe();
          return throwError(() => refreshErr);
        })
      );
    })
  );
};
