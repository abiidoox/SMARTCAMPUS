import { Injectable, signal } from '@angular/core';

export type ConfirmTone = 'danger' | 'primary';

export interface ConfirmOptions {
  title: string;
  message: string;
  details?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
}

export interface ConfirmState {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly stateSignal = signal<ConfirmState | null>(null);

  readonly current = this.stateSignal.asReadonly();

  confirm(options: ConfirmOptions): Promise<boolean> {
    const active = this.stateSignal();
    if (active) {
      active.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      this.stateSignal.set({ options, resolve });
    });
  }

  resolve(confirmed: boolean): void {
    const active = this.stateSignal();
    if (!active) {
      return;
    }
    active.resolve(confirmed);
    this.stateSignal.set(null);
  }
}
