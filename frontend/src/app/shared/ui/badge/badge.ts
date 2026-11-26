import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Tone } from '../../../core/models/api.model';

@Component({
  selector: 'app-badge',
  template: `
    <span [class]="classes()">
      @if (dot()) {
        <span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>
      }
      <ng-content />
    </span>
  `,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeComponent {
  readonly tone = input<Tone>('neutral');
  readonly dot = input(false);
  readonly size = input<'sm' | 'md'>('sm');

  protected readonly classes = computed(() => {
    const tones: Record<Tone, string> = {
      neutral: 'bg-line/60 text-ink-soft ring-line',
      success: 'bg-success-50 text-success-700 ring-success-100',
      warning: 'bg-warning-50 text-warning-700 ring-warning-100',
      danger: 'bg-danger-50 text-danger-700 ring-danger-100',
      info: 'bg-info-50 text-info-700 ring-info-100',
      brand: 'bg-brand-50 text-brand-700 ring-brand-100',
    };
    const size = this.size() === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';
    return `inline-flex items-center gap-1.5 rounded-full font-medium ring-1 ring-inset ${size} ${tones[this.tone()]}`;
  });
}
