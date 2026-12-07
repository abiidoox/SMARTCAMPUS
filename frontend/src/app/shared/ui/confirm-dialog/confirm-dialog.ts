import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ConfirmService } from '../../../core/services/confirm.service';
import { ButtonComponent } from '../button/button';
import { ModalComponent } from '../modal/modal';

@Component({
  selector: 'app-confirm-dialog',
  imports: [ModalComponent, ButtonComponent],
  template: `
    @if (confirm.current(); as state) {
      <app-modal
        [open]="true"
        [title]="state.options.title"
        [description]="state.options.message"
        size="sm"
        (closed)="confirm.resolve(false)"
      >
        @if (state.options.details) {
          <p class="text-sm text-muted">{{ state.options.details }}</p>
        }
        <div footer class="flex items-center justify-end gap-2">
          <app-button variant="outline" (click)="confirm.resolve(false)">
            {{ state.options.cancelLabel || 'Annuler' }}
          </app-button>
          <app-button
            [variant]="state.options.tone === 'danger' ? 'danger' : 'primary'"
            (click)="confirm.resolve(true)"
          >
            {{ state.options.confirmLabel || 'Confirmer' }}
          </app-button>
        </div>
      </app-modal>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  protected readonly confirm = inject(ConfirmService);
}
