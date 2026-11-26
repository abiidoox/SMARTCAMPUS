import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { ApiErrorEnvelope } from '../models/api.model';
import { CsrfService } from '../services/csrf.service';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isCsrfFailure(error: unknown): error is HttpErrorResponse {
  if (!(error instanceof HttpErrorResponse) || error.status !== 403) {
    return false;
  }
  const body = error.error as Partial<ApiErrorEnvelope> | null;
  return body?.error?.code === 'csrf_failed';
}

export const csrfInterceptor: HttpInterceptorFn = (request, next) => {
  if (!UNSAFE_METHODS.has(request.method)) {
    return next(request);
  }

  const csrf = inject(CsrfService);

  const sendWithToken = (token: string) =>
    next(
      request.clone({
        setHeaders: { 'X-CSRFToken': token },
      }),
    );

  return csrf.ensureToken().pipe(
    switchMap((token) => sendWithToken(token)),
    catchError((error: unknown) => {
      if (isCsrfFailure(error)) {
        return csrf
          .ensureToken(true)
          .pipe(switchMap((token) => sendWithToken(token)));
      }
      return throwError(() => error);
    }),
  );
};
