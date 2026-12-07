import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { IconName } from '../../../core/constants/icons';
import { Tone } from '../../../core/models/api.model';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../icon/icon';

const BASE =
  'pointer-events-auto flex w-full animate-toast-in items-start gap-3 rounded-xl border bg-surface px-4 py-3 shadow-overlay';

const TONES: Record<Tone, { wrap: string; icon: IconName; accent: string }> = {
  neutral: { wrap: 'border-line', icon: 'info', accent: 'text-muted' },
  info: { wrap: 'border-info-100', icon: 'info', accent: 'text-info-600' },
  success: { wrap: 'border-success-100', icon: 'check-circle', accent: 'text-success-600' },
  warning: { wrap: 'border-warning-100', icon: 'alert-triangle', accent: 'text-warning-600' },
  danger: { wrap: 'border-danger-100', icon: 'x-circle', accent: 'text-danger-600' },
  brand: { wrap: 'border-brand-100', icon: 'info', accent: 'text-brand-600' },
};

@Component({
  selector: 'app-toast-container',
  imports: [IconComponent],
  template: `
    <div
      class="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of toasts.messages(); track toast.id) {
        <div [class]="toastClasses(toast.tone)" role="status">
          <span [class]="accentClasses(toast.tone)">
            <app-icon [name]="styles(toast.tone).icon" [size]="18" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium text-ink">{{ toast.title }}</p>
            @if (toast.message) {
              <p class="mt-0.5 text-xs leading-5 text-muted">{{ toast.message }}</p>
            }
          </div>
          <button
            type="button"
            class="-mt-1 -mr-1 rounded p-1 text-faint transition-colors hover:text-ink"
            aria-label="Fermer la notification"
            (click)="toasts.dismiss(toast.id)"
          >
            <app-icon name="x" [size]="14" />
          </button>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);

  protected styles(tone: Tone) {
    return TONES[tone];
  }

  protected toastClasses(tone: Tone): string {
    return `${BASE} ${TONES[tone].wrap}`;
  }

  protected accentClasses(tone: Tone): string {
    return `mt-0.5 ${TONES[tone].accent}`;
  }
}
