import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  input,
  model,
} from '@angular/core';

import { IconComponent } from '../icon/icon';

@Component({
  selector: 'app-search-input',
  imports: [IconComponent],
  template: `
    <div class="relative">
      <app-icon
        name="search"
        [size]="16"
        class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint"
      />
      <input
        type="search"
        class="field-input pl-9"
        [class.pr-9]="value()"
        [placeholder]="placeholder()"
        [attr.aria-label]="label()"
        [value]="value()"
        (input)="onInput($event)"
      />
      @if (value()) {
        <button
          type="button"
          class="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-faint transition-colors hover:text-ink"
          [attr.aria-label]="'Effacer : ' + label()"
          (click)="clear()"
        >
          <app-icon name="x" [size]="14" />
        </button>
      }
    </div>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputComponent implements OnDestroy {
  readonly value = model('');
  readonly placeholder = input('Search…');
  readonly label = input('Search');
  readonly debounceMs = input(300);

  private timer: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    this.cancel();
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.cancel();
    this.timer = setTimeout(() => this.value.set(value), this.debounceMs());
  }

  protected clear(): void {
    this.cancel();
    this.value.set('');
  }

  private cancel(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
