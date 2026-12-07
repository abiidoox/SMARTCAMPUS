import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

import { ConfirmService } from '../services/confirm.service';

export interface CanComponentDeactivate {
  hasUnsavedChanges(): boolean;
}

export const pendingChangesGuard: CanDeactivateFn<CanComponentDeactivate> = async (
  component,
) => {
  if (!component?.hasUnsavedChanges()) {
    return true;
  }

  return inject(ConfirmService).confirm({
    title: 'Abandonner les modifications non enregistrées ?',
    message: 'Vos modifications seront perdues si vous quittez cette page.',
    confirmLabel: 'Abandonner les modifications',
    cancelLabel: 'Continuer la modification',
    tone: 'danger',
  });
};
