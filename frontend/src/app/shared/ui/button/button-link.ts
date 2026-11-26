import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { ButtonSize, ButtonVariant, buttonClasses } from './button.styles';

@Component({
  selector: 'app-button-link',
  template: `
    <a
      [attr.href]="resolvedHref()"
      [attr.target]="external() ? '_blank' : null"
      [attr.rel]="external() ? 'noopener noreferrer' : null"
      [class]="classes()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.title]="title() || null"
      (click)="onClick($event)"
    >
      <ng-content select="[icon]" />
      <ng-content />
    </a>
  `,
  host: { class: 'inline-flex', '[class.w-full]': 'block()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonLinkComponent {
  private readonly router = inject(Router);

  readonly routerLink = input<string | readonly any[] | null>(null);
  readonly href = input<string | null>(null);
  readonly external = input(false);
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly iconOnly = input(false);
  readonly block = input(false);
  readonly ariaLabel = input('');
  readonly title = input('');

  protected readonly classes = computed(() =>
    buttonClasses(this.variant(), this.size(), this.iconOnly(), this.block()),
  );

  protected readonly resolvedHref = computed(() => {
    const href = this.href();
    if (href) {
      return href;
    }
    const link = this.routerLink();
    if (!link) {
      return null;
    }
    return typeof link === 'string'
      ? link
      : this.router.serializeUrl(this.router.createUrlTree(link));
  });

  protected onClick(event: MouseEvent): void {
    if (this.href() || this.external()) {
      return;
    }
    const link = this.routerLink();
    if (!link) {
      return;
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    if (typeof link === 'string') {
      void this.router.navigateByUrl(link);
    } else {
      void this.router.navigate(link);
    }
  }
}
