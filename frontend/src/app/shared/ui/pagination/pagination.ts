import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { IconComponent } from '../icon/icon';

const PAGE_SIZES = [10, 20, 50, 100];

@Component({
  selector: 'app-pagination',
  imports: [IconComponent],
  template: `
    <div
      class="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <p class="text-xs text-muted">
        Showing
        <span class="font-medium text-ink-soft">{{ rangeStart() }}</span
        >–<span class="font-medium text-ink-soft">{{ rangeEnd() }}</span>
        sur <span class="font-medium text-ink-soft">{{ total() }}</span>
      </p>

      <div class="flex items-center justify-between gap-3 sm:justify-end">
        <label class="flex items-center gap-2 text-xs text-muted">
          <span class="hidden sm:inline">Lignes</span>
          <select
            class="h-8 rounded-md border border-line-strong bg-surface pr-7 pl-2 text-xs text-ink-soft shadow-xs focus:border-brand-500 focus:outline-none"
            [value]="pageSize()"
            (change)="onPageSize($event)"
            aria-label="Lignes par page"
          >
            @for (size of pageSizes; track size) {
              <option [value]="size">{{ size }}</option>
            }
          </select>
        </label>

        <div class="flex items-center gap-1">
          <button
            type="button"
            class="flex size-8 items-center justify-center rounded-md border border-line-strong bg-surface text-ink-soft shadow-xs transition-colors hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-40"
            [disabled]="page() <= 1"
            aria-label="Page précédente"
            (click)="pageChange.emit(page() - 1)"
          >
            <app-icon name="chevron-left" [size]="15" />
          </button>
          <span class="px-2 text-xs text-muted">
            Page <span class="font-medium text-ink-soft">{{ page() }}</span> of
            <span class="font-medium text-ink-soft">{{ totalPages() }}</span>
          </span>
          <button
            type="button"
            class="flex size-8 items-center justify-center rounded-md border border-line-strong bg-surface text-ink-soft shadow-xs transition-colors hover:bg-surface-subtle disabled:pointer-events-none disabled:opacity-40"
            [disabled]="page() >= totalPages()"
            aria-label="Page suivante"
            (click)="pageChange.emit(page() + 1)"
          >
            <app-icon name="chevron-right" [size]="15" />
          </button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  readonly page = input(1);
  readonly totalPages = input(0);
  readonly total = input(0);
  readonly pageSize = input(20);
  readonly rangeStart = input(0);
  readonly rangeEnd = input(0);
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly pageSizes = PAGE_SIZES;

  protected onPageSize(event: Event): void {
    this.pageSizeChange.emit(Number((event.target as HTMLSelectElement).value));
  }
}
