import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IconName } from '../../../core/constants/icons';
import { IconComponent } from '../icon/icon';

@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  template: `
    <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div
        class="mb-4 flex size-11 items-center justify-center rounded-xl border border-line bg-surface-subtle text-muted"
      >
        <app-icon [name]="icon()" [size]="20" />
      </div>
      <h3 class="text-sm font-semibold text-ink">{{ title() }}</h3>
      @if (description()) {
        <p class="mt-1 max-w-sm text-sm text-muted">{{ description() }}</p>
      }
      <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
        <ng-content />
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly icon = input<IconName>('inbox');
  readonly title = input.required<string>();
  readonly description = input('');
}
