import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { IconComponent } from '../icon/icon';
import { ButtonSize, ButtonVariant, buttonClasses, buttonIconSize } from './button.styles';

@Component({
  selector: 'app-button',
  imports: [IconComponent],
  template: `
    <button
      [type]="type()"
      [class]="classes()"
      [disabled]="disabled() || loading()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.title]="title() || null"
    >
      @if (loading()) {
        <app-icon name="spinner" [size]="iconSize()" class="animate-spin" />
      } @else {
        <ng-content select="[icon]" />
      }
      <ng-content />
    </button>
  `,
  host: { class: 'inline-flex', '[class.w-full]': 'block()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly iconOnly = input(false);
  readonly block = input(false);
  readonly ariaLabel = input('');
  readonly title = input('');

  protected readonly classes = computed(() =>
    buttonClasses(this.variant(), this.size(), this.iconOnly(), this.block()),
  );
  protected readonly iconSize = computed(() => buttonIconSize(this.size()));
}
