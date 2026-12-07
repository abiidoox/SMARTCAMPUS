import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IconComponent } from '../icon/icon';

export interface BreadcrumbItem {
  label: string;
  link?: string;
}

@Component({
  selector: 'app-breadcrumbs',
  imports: [RouterLink, IconComponent],
  template: `
    <nav aria-label="Fil d’Ariane" class="mb-2">
      <ol class="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        @for (item of items(); track item.label; let last = $last) {
          <li class="flex items-center gap-1.5">
            @if (item.link && !last) {
              <a
                [routerLink]="item.link"
                class="rounded transition-colors hover:text-ink"
                >{{ item.label }}</a
              >
            } @else {
              <span [class.text-ink-soft]="last">{{ item.label }}</span>
            }
            @if (!last) {
              <app-icon name="chevron-right" [size]="12" class="text-faint" />
            }
          </li>
        }
      </ol>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbsComponent {
  readonly items = input<BreadcrumbItem[]>([]);
}
