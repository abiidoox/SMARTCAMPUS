import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-field',
  template: `
    <div class="w-full">
      @if (label()) {
        <label class="field-label" [attr.for]="forId() || null">
          {{ label() }}
          @if (required()) {
            <span class="text-danger-500" aria-hidden="true">*</span>
          }
        </label>
      }
      <ng-content />
      @if (error()) {
        <p class="field-error" role="alert">{{ error() }}</p>
      } @else if (hint()) {
        <p class="field-hint">{{ hint() }}</p>
      }
    </div>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldComponent {
  readonly label = input('');
  readonly forId = input('');
  readonly hint = input('');
  readonly error = input<string | null>(null);
  readonly required = input(false);
}
