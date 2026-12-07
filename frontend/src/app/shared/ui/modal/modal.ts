import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

import { IconComponent } from '../icon/icon';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

let nextId = 0;

@Component({
  selector: 'app-modal',
  imports: [IconComponent],
  template: `
    @if (open()) {
      <dialog
        #dialog
        [class]="classes()"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="description() ? descriptionId : null"
        (cancel)="onCancel($event)"
        (click)="onDialogClick($event)"
      >
        <div class="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div
            class="flex items-start justify-between gap-4 border-b border-line px-5 py-4"
          >
            <div class="min-w-0">
              <h2 [id]="titleId" class="text-base font-semibold text-ink">
                {{ title() }}
              </h2>
              @if (description()) {
                <p [id]="descriptionId" class="mt-0.5 text-sm text-muted">
                  {{ description() }}
                </p>
              }
            </div>
            <button
              type="button"
              class="-mt-1 -mr-1 rounded-md p-1.5 text-faint transition-colors hover:bg-line/50 hover:text-ink"
              aria-label="Fermer la boîte de dialogue"
              (click)="closed.emit()"
            >
              <app-icon name="x" [size]="18" />
            </button>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5">
            <ng-content />
          </div>

          <div
            class="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-subtle px-5 py-3.5"
          >
            <ng-content select="[footer]" />
          </div>
        </div>
      </dialog>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly description = input('');
  readonly size = input<ModalSize>('md');
  readonly closed = output<void>();

  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly id = ++nextId;

  protected readonly titleId = `modal-title-${this.id}`;
  protected readonly descriptionId = `modal-description-${this.id}`;

  protected readonly classes = computed(
    () =>
      `m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden rounded-xl border border-line bg-surface p-0 text-ink shadow-overlay ${SIZES[this.size()]}`,
  );

  constructor() {
    effect((onCleanup) => {
      const element = this.dialogRef()?.nativeElement;
      if (!this.open() || !element) {
        return;
      }

      if (!element.open) {
        element.showModal();
      }

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      onCleanup(() => {
        document.body.style.overflow = previousOverflow;
        if (element.open) {
          element.close();
        }
      });
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }

  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialogRef()?.nativeElement) {
      this.closed.emit();
    }
  }
}
