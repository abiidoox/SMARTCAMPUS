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
    title: 'Discard unsaved changes?',
    message: 'Your edits have not been saved. Leaving now will discard them.',
    confirmLabel: 'Discard changes',
    cancelLabel: 'Keep editing',
    tone: 'danger',
  });
};
