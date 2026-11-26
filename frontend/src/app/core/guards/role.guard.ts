import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const staffGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (auth.isStaff()) {
    return true;
  }
  toast.error('Access denied', 'Staff access is required for this page.');
  return router.createUrlTree(['/']);
};

export const superuserGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (auth.isSuperuser()) {
    return true;
  }
  toast.error('Access denied', 'Administrator access is required for this page.');
  return router.createUrlTree(['/']);
};
