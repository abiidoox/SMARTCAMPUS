import { Injectable, signal } from '@angular/core';

import { Tone } from '../models/api.model';

export interface ToastMessage {
  id: string;
  tone: Tone;
  title: string;
  message?: string;
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly messagesSignal = signal<ToastMessage[]>([]);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  readonly messages = this.messagesSignal.asReadonly();

  success(title: string, message?: string, duration = 4500): string {
    return this.show('success', title, message, duration);
  }

  error(title: string, message?: string, duration = 7000): string {
    return this.show('danger', title, message, duration);
  }

  warning(title: string, message?: string, duration = 6000): string {
    return this.show('warning', title, message, duration);
  }

  info(title: string, message?: string, duration = 5000): string {
    return this.show('info', title, message, duration);
  }

  show(tone: Tone, title: string, message?: string, duration = 4500): string {
    const id = crypto.randomUUID();
    const toast: ToastMessage = { id, tone, title, message, duration };
    this.messagesSignal.update((messages) => [...messages, toast]);

    if (duration > 0) {
      this.timers.set(
        id,
        setTimeout(() => this.dismiss(id), duration),
      );
    }
    return id;
  }

  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.messagesSignal.update((messages) => messages.filter((message) => message.id !== id));
  }

  clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.messagesSignal.set([]);
  }
}
