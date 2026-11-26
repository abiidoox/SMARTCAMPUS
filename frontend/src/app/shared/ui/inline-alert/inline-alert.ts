import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { IconName } from '../../../core/constants/icons';
import { Tone } from '../../../core/models/api.model';
import { IconComponent } from '../icon/icon';

const BASE = 'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm';

const TONES: Record<Tone, { wrap: string; icon: string; name: IconName }> = {
  neutral: { wrap: 'border-line bg-surface-subtle text-ink-soft', icon: 'text-muted', name: 'info' },
  info: { wrap: 'border-info-100 bg-info-50 text-info-700', icon: 'text-info-600', name: 'info' },
  success: {
    wrap: 'border-success-100 bg-success-50 text-success-700',
    icon: 'text-success-600',
    name: 'check-circle',
  },
  warning: {
    wrap: 'border-warning-100 bg-warning-50 text-warning-700',
    icon: 'text-warning-600',
    name: 'alert-triangle',
  },
  danger: {
    wrap: 'border-danger-100 bg-danger-50 text-danger-700',
    icon: 'text-danger-600',
    name: 'alert-circle',
  },
  brand: {
    wrap: 'border-brand-100 bg-brand-50 text-brand-700',
    icon: 'text-brand-600',
    name: 'info',
  },
};

@Component({
  selector: 'app-inline-alert',
  imports: [IconComponent],
  template: `
    <div [class]="classes()" [attr.role]="role()">
      <span [class]="iconClasses()">
        <app-icon [name]="styles().name" [size]="16" />
      </span>
      <div class="min-w-0 flex-1">
        @if (title()) {
          <p class="font-medium">{{ title() }}</p>
        }
        <div [class.mt-0.5]="title()">
          <ng-content />
        </div>
      </div>
      @if (dismissible()) {
        <button
          type="button"
          class="rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
          aria-label="Dismiss"
          (click)="dismissed.emit()"
        >
          <app-icon name="x" [size]="14" />
        </button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InlineAlertComponent {
  readonly tone = input<Tone>('info');
  readonly title = input('');
  readonly dismissible = input(false);
  readonly dismissed = output<void>();

  protected readonly styles = computed(() => TONES[this.tone()]);
  protected readonly classes = computed(() => `${BASE} ${this.styles().wrap}`);
  protected readonly iconClasses = computed(
    () => `mt-0.5 ${this.styles().icon}`,
  );
  protected readonly role = computed(() =>
    this.tone() === 'danger' || this.tone() === 'warning' ? 'alert' : 'status',
  );
}
