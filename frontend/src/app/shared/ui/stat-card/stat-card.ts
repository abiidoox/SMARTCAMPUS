import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { IconName } from '../../../core/constants/icons';
import { Tone } from '../../../core/models/api.model';
import { IconComponent } from '../icon/icon';

const TONES: Record<Tone, string> = {
  neutral: 'bg-line/60 text-ink-soft',
  info: 'bg-info-50 text-info-600',
  success: 'bg-success-50 text-success-600',
  warning: 'bg-warning-50 text-warning-600',
  danger: 'bg-danger-50 text-danger-600',
  brand: 'bg-brand-50 text-brand-600',
};

const BASE =
  'flex size-8 shrink-0 items-center justify-center rounded-lg';

@Component({
  selector: 'app-stat-card',
  imports: [IconComponent],
  template: `
    <div class="card p-5">
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-medium text-muted">{{ label() }}</p>
        <span [class]="iconClasses()">
          <app-icon [name]="icon()" [size]="16" />
        </span>
      </div>
      <p class="mt-3 text-2xl font-semibold tracking-tight text-ink tabular-nums">
        {{ value() }}
      </p>
      <div class="mt-1 text-xs text-muted">
        <ng-content />
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input<IconName>('activity');
  readonly tone = input<Tone>('brand');

  protected readonly iconClasses = computed(
    () => `${BASE} ${TONES[this.tone()]}`,
  );
}
