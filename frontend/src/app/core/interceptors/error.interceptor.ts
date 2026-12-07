import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { ApiError } from '../models/api-error';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  return next(request).pipe(
    catchError((error: unknown) => {
      const apiError = ApiError.from(error);

      if (apiError.status === 401) {
        if (!request.url.includes('/auth/me/') && !request.url.includes('/auth/login/')) {
          auth.clearSession();
          if (!router.url.startsWith('/login')) {
            void router.navigate(['/login'], {
              queryParams: { returnUrl: router.url, expired: '1' },
            });
          }
        }
        return throwError(() => apiError);
      }

      if (apiError.status === 0) {
        toast.error('Erreur réseau', apiError.message);
      } else if (apiError.status === 403 && apiError.code === 'permission_denied') {
        toast.error('Accès refusé', apiError.message);
      } else if (apiError.status >= 500) {
        toast.error('Erreur serveur', apiError.message);
      }

      return throwError(() => apiError);
    }),
  );
};
