import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AlertSeverity } from '../../core/models/campus.model';
import { NotificationsService } from '../../core/services/notifications.service';
import { relativeTime } from '../../core/utils/date.utils';
import { IconComponent } from '../../shared/ui/icon/icon';
import { PopoverComponent } from '../../shared/ui/popover/popover';

const SEVERITY_DOTS: Record<AlertSeverity, string> = {
  INFO: 'bg-info-500',
  WARNING: 'bg-warning-500',
  CRITICAL: 'bg-danger-500',
};

@Component({
  selector: 'app-notifications-menu',
  imports: [RouterLink, IconComponent, PopoverComponent],
  template: `
    <app-popover align="end">
      <button
        trigger
        type="button"
        class="relative flex size-9 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-line/50 hover:text-ink"
        [attr.aria-label]="
          notifications.activeCount() > 0
            ? 'Alertes actives : ' + notifications.activeCount() + ' active'
            : 'Alertes actives'
        "
      >
        <app-icon name="bell" [size]="18" />
        @if (notifications.activeCount() > 0) {
          <span
            class="absolute top-0.5 right-0.5 flex min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-semibold text-white"
          >
            {{ notifications.activeCount() > 9 ? '9+' : notifications.activeCount() }}
          </span>
        }
      </button>

      <div class="w-[calc(100vw-2rem)] max-w-sm">
        <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <p class="text-sm font-semibold text-ink">Alertes actives</p>
            <p class="text-[11px] text-muted">Alertes ouvertes et acquittées</p>
          </div>
          <button
            type="button"
            class="flex size-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-line/50 hover:text-ink"
            aria-label="Actualiser les alertes"
            (click)="notifications.refresh()"
          >
            <app-icon
              name="refresh-cw"
              [size]="14"
              [class.animate-spin]="notifications.loading()"
            />
          </button>
        </div>

        @if (notifications.error()) {
          <p class="px-4 py-6 text-center text-xs text-muted">
            Impossible d’actualiser les alertes. Réessayez dans un instant.
          </p>
        } @else if (notifications.loading() && notifications.latest().length === 0) {
          <div class="space-y-3 px-4 py-4">
            @for (row of [1, 2, 3]; track row) {
              <div class="flex gap-3">
                <span class="mt-1 size-1.5 rounded-full bg-line"></span>
                <div class="flex-1 space-y-1.5">
                  <div class="skeleton h-3 w-full"></div>
                  <div class="skeleton h-2.5 w-2/3"></div>
                </div>
              </div>
            }
          </div>
        } @else if (notifications.latest().length === 0) {
          <div class="px-4 py-8 text-center">
            <span
              class="mx-auto mb-3 flex size-9 items-center justify-center rounded-full bg-success-50 text-success-600"
            >
              <app-icon name="check-circle" [size]="18" />
            </span>
            <p class="text-sm font-medium text-ink">Aucune alerte active</p>
            <p class="mt-0.5 text-xs text-muted">Les conditions surveillées sont normales.</p>
          </div>
        } @else {
          <ul class="max-h-80 divide-y divide-line overflow-y-auto">
            @for (alert of notifications.latest(); track alert.id) {
              <li>
                <a
                  routerLink="/alerts"
                  class="flex gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle"
                >
                  <span
                    [class]="dot(alert.severity)"
                    aria-hidden="true"
                  ></span>
                  <span class="min-w-0">
                    <span class="block truncate text-xs font-medium text-ink">
                      {{ alert.message }}
                    </span>
                    <span class="mt-0.5 block text-[11px] text-muted">
                      {{ alert.sensor_detail.device_id }} ·
                      {{ relativeTime(alert.created_at) }}
                    </span>
                  </span>
                </a>
              </li>
            }
          </ul>
        }

        <div class="border-t border-line p-1.5">
          <a routerLink="/alerts" class="menu-item justify-center text-xs font-medium">
            Voir toutes les alertes
            <app-icon name="arrow-right" [size]="13" />
          </a>
        </div>
      </div>
    </app-popover>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationsMenuComponent {
  protected readonly notifications = inject(NotificationsService);

  protected dot(severity: AlertSeverity): string {
    return `mt-1.5 size-1.5 shrink-0 rounded-full ${SEVERITY_DOTS[severity]}`;
  }

  protected readonly relativeTime = relativeTime;
}
