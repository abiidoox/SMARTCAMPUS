import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { IconComponent } from '../icon/icon';

@Component({
  selector: 'app-sort-header',
  imports: [IconComponent],
  template: `
    <button type="button" class="th-sort" (click)="sortChange.emit(field())">
      <span>{{ label() }}</span>
      @if (active()) {
        <app-icon
          [name]="direction() === 'asc' ? 'chevron-up' : 'chevron-down'"
          [size]="12"
        />
      }
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SortHeaderComponent {
  readonly label = input.required<string>();
  readonly field = input.required<string>();
  readonly active = input(false);
  readonly direction = input<'asc' | 'desc'>('asc');
  readonly sortChange = output<string>();
}
