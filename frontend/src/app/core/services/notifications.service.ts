import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { ActiveAlertsResponse } from '../models/campus.model';
import { ApiError } from '../models/api-error';
import { AlertsService } from './alerts.service';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly alerts = inject(AlertsService);
  private readonly dataSignal = signal<ActiveAlertsResponse>({ count: 0, results: [] });
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<ApiError | null>(null);
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly data = this.dataSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly activeCount = computed(() => this.dataSignal().count);
  readonly latest = computed(() => this.dataSignal().results);

  private readonly onFocus = (): void => {
    this.refresh();
  };

  startPolling(): void {
    if (this.timer) {
      return;
    }
    this.refresh();
    this.timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.refresh();
      }
    }, 60_000);
    window.addEventListener('focus', this.onFocus);
  }

  stopPolling(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    window.removeEventListener('focus', this.onFocus);
  }

  refresh(): void {
    this.loadingSignal.set(true);
    this.alerts
      .active()
      .pipe(finalize(() => this.loadingSignal.set(false)))
      .subscribe({
        next: (data) => {
          this.dataSignal.set(data);
          this.errorSignal.set(null);
        },
        error: (error: unknown) => {
          this.errorSignal.set(ApiError.from(error));
        },
      });
  }
}
