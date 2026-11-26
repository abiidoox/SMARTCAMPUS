import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZES: Record<AvatarSize, string> = {
  xs: 'size-6 text-[10px]',
  sm: 'size-8 text-xs',
  md: 'size-9 text-sm',
  lg: 'size-12 text-base',
};

@Component({
  selector: 'app-avatar',
  template: `
    <span
      [class]="classes()"
      [attr.role]="name() ? 'img' : null"
      [attr.aria-label]="name() || null"
      [attr.aria-hidden]="name() ? null : 'true'"
    >
      {{ initials() }}
    </span>
  `,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarComponent {
  readonly initials = input.required<string>();
  readonly name = input('');
  readonly size = input<AvatarSize>('md');
  readonly tone = input<'brand' | 'neutral' | 'dark'>('brand');

  protected readonly classes = computed(() => {
    const tone =
      this.tone() === 'dark'
        ? 'bg-ink text-white'
        : this.tone() === 'neutral'
          ? 'bg-line/70 text-ink-soft'
          : 'bg-brand-100 text-brand-700';
    return `inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase tracking-wide ${SIZES[this.size()]} ${tone}`;
  });
}
