import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { ApiError } from '../../../core/models/api-error';
import { IconComponent } from '../icon/icon';

@Component({
  selector: 'app-error-state',
  imports: [IconComponent],
  template: `
    <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div
        class="mb-4 flex size-11 items-center justify-center rounded-xl border border-danger-100 bg-danger-50 text-danger-600"
      >
        <app-icon name="alert-circle" [size]="20" />
      </div>
      <h3 class="text-sm font-semibold text-ink">{{ title() }}</h3>
      <p class="mt-1 max-w-md text-sm text-muted">
        {{ error()?.message || 'Une erreur inattendue est survenue.' }}
      </p>
      <button
        type="button"
        class="mt-5 inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink-soft shadow-xs transition-colors hover:bg-surface-subtle"
        (click)="retry.emit()"
      >
        <app-icon name="refresh-cw" [size]="15" />
        Réessayer
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorStateComponent {
  readonly error = input<ApiError | null>(null);
  readonly title = input('Une erreur est survenue');
  readonly retry = output<void>();
}
