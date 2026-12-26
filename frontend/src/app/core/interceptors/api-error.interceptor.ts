import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthSessionService } from '../auth/auth-session.service';

export const apiErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const session = inject(AuthSessionService);
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('prm-access-token') : null;
  const correlationId = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `prm-${Date.now()}`;
  const headers: Record<string, string> = { 'X-Correlation-Id': correlationId };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return next(request.clone({ setHeaders: headers })).pipe(catchError((error: unknown) => {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401 && !request.url.includes('/auth/')) {
        if (token && !token.startsWith('mock.jwt.')) {
          return session.refreshSession().pipe(
            switchMap(response => next(request.clone({
              setHeaders: { Authorization: `Bearer ${response.data.accessToken}` }
            }))),
            catchError((refreshError: unknown) => {
              session.logout();
              void router.navigateByUrl('/login');
              return throwError(() => refreshError);
            })
          );
        }
        session.logout();
        void router.navigateByUrl('/login');
      }
      if (error.status === 403) void router.navigate(['/not-found'], { queryParams: { error: 'forbidden' } });
      if (error.status === 404) void router.navigateByUrl('/not-found');
      if (error.status >= 500) console.error(`[PRM ${correlationId}] API failure`, error.message);
    }
    return throwError(() => error);
  }));
};
