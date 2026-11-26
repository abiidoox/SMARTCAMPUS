import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  template: `
    <header
      class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div class="min-w-0">
        <ng-content select="[breadcrumbs]" />
        <h1 class="text-2xl font-semibold tracking-tight text-ink">
          {{ title() }}
        </h1>
        @if (description()) {
          <p class="mt-1 max-w-2xl text-sm text-muted">{{ description() }}</p>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2 sm:justify-end">
        <ng-content />
      </div>
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input('');
}
