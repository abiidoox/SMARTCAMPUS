import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { IconComponent } from '../icon/icon';

@Component({
  selector: 'app-checkbox',
  imports: [IconComponent],
  template: `
    <label
      class="flex cursor-pointer items-start gap-2.5 select-none"
      [class.opacity-60]="disabled()"
    >
      <input
        type="checkbox"
        class="peer sr-only"
        [checked]="checked()"
        [disabled]="disabled()"
        (change)="onInput($event)"
        (blur)="onTouched()"
      />
      <span
        class="mt-px flex size-4 shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500/40 peer-focus-visible:ring-offset-2"
        [class.border-brand-600]="checked()"
        [class.bg-brand-600]="checked()"
        [class.text-white]="checked()"
        [class.border-line-strong]="!checked()"
        [class.bg-surface]="!checked()"
        aria-hidden="true"
      >
        @if (checked()) {
          <app-icon name="check" [size]="12" [strokeWidth]="3" />
        }
      </span>
      <span class="text-sm leading-5 text-ink-soft"><ng-content /></span>
    </label>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckboxComponent),
      multi: true,
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxComponent implements ControlValueAccessor {
  readonly checked = signal(false);
  readonly disabled = signal(false);

  protected onTouched: () => void = () => {};
  private onChange: (value: boolean) => void = () => {};

  writeValue(value: boolean): void {
    this.checked.set(!!value);
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).checked;
    this.checked.set(value);
    this.onChange(value);
  }
}
