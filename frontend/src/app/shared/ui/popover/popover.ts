import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-popover',
  template: `
    <div class="relative">
      <div (click)="toggle()">
        <ng-content select="[trigger]" />
      </div>

      @if (open()) {
        <div
          class="absolute z-40 mt-2 min-w-56 animate-scale-in rounded-xl border border-line bg-surface shadow-overlay"
          [class.right-0]="align() === 'end'"
          [class.left-0]="align() === 'start'"
          (click)="onPanelClick($event)"
        >
          <ng-content />
        </div>
      }
    </div>
  `,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverComponent {
  readonly align = input<'start' | 'end'>('end');
  readonly open = signal(false);

  private readonly host = inject(ElementRef<HTMLElement>);

  toggle(): void {
    this.open.update((value) => !value);
  }

  close(): void {
    this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target && !this.host.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.open.set(false);
  }

  protected onPanelClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a,button')) {
      this.open.set(false);
    }
  }
}
