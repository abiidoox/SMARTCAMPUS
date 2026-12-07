import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import {
  ALERT_SEVERITY_OPTIONS,
  ALERT_STATUS_OPTIONS,
  SENSOR_TYPE_OPTIONS,
} from '../../core/constants/options';
import { ApiError } from '../../core/models/api-error';
import { Alert } from '../../core/models/campus.model';
import { AlertsService } from '../../core/services/alerts.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { LookupService } from '../../core/services/lookup.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { ToastService } from '../../core/services/toast.service';
import { formatDateTime } from '../../core/utils/format.utils';
import { relativeTime } from '../../core/utils/date.utils';
import { ListState } from '../../core/utils/list-state';
import { alertStatusTone, severityTone } from '../../core/utils/tone.utils';
import { BadgeComponent } from '../../shared/ui/badge/badge';
import { ButtonComponent } from '../../shared/ui/button/button';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state';
import { IconComponent } from '../../shared/ui/icon/icon';
import { PageHeaderComponent } from '../../shared/ui/page-header/page-header';
import { PaginationComponent } from '../../shared/ui/pagination/pagination';
import { SearchInputComponent } from '../../shared/ui/search-input/search-input';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton';
import { SortHeaderComponent } from '../../shared/ui/sort-header/sort-header';

@Component({
  selector: 'app-alerts-page',
  imports: [
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    IconComponent,
    PageHeaderComponent,
    PaginationComponent,
    SearchInputComponent,
    SkeletonComponent,
    SortHeaderComponent,
  ],
  template: `
    <app-page-header
      title="Alertes"
      description="Alertes actives et historiques issues des mesures collectées."
    >
      <app-button variant="outline" [loading]="list.loading()" (click)="list.load()">
        <app-icon icon name="refresh-cw" [size]="16" />
        Actualiser
      </app-button>
    </app-page-header>

    <section class="card" aria-label="Alertes">
      <div class="card-header">
        <div class="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap xl:items-center">
          <app-search-input
            class="w-full xl:w-56"
            [value]="list.search()"
            (valueChange)="list.setSearch($event)"
            placeholder="Rechercher les alertes…"
            label="Rechercher les alertes"
          />
          <select
            class="field-select w-full xl:w-40"
            [value]="statusValue()"
            (change)="onStatusChange($event)"
            aria-label="Filtrer par état"
          >
            <option value="">Tous les états</option>
            @for (option of statusOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
          <select
            class="field-select w-full xl:w-40"
            [value]="severityValue()"
            (change)="onSeverityChange($event)"
            aria-label="Filtrer par gravité"
          >
            <option value="">Toutes les gravités</option>
            @for (option of severityOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
          <select
            class="field-select w-full xl:w-40"
            [value]="typeValue()"
            (change)="onTypeChange($event)"
            aria-label="Filtrer par type de capteur"
          >
            <option value="">Tous les types</option>
            @for (option of typeOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
          <select
            class="field-select w-full xl:w-44"
            [value]="roomValue()"
            (change)="onRoomChange($event)"
            aria-label="Filtrer par salle"
          >
            <option value="">Toutes les salles</option>
            @for (room of lookup.rooms(); track room.id) {
              <option [value]="room.id">{{ room.code }} · {{ room.name }}</option>
            }
          </select>
        </div>
        <p class="text-xs text-muted">
          {{ list.total() }} {{ list.total() === 1 ? 'alert' : 'alerts' }}
        </p>
      </div>

      @if (list.error()) {
        <app-error-state [error]="list.error()" (retry)="list.load()" />
      } @else if (list.loading() && list.items().length === 0) {
        <div class="space-y-3 p-5">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="flex items-center gap-4">
              <app-skeleton width="5rem" height="0.9rem" />
              <app-skeleton width="16rem" height="0.9rem" />
              <app-skeleton width="7rem" height="0.9rem" />
              <app-skeleton width="5rem" height="0.9rem" class="ml-auto" />
            </div>
          }
        </div>
      } @else if (list.isEmpty()) {
        <app-empty-state
          icon="bell"
          title="Aucune alerte"
          [description]="
            hasFilters()
              ? 'Modifiez la recherche ou les filtres.'
              : 'Alerts are created only when an active rule detects an abnormal reading.'
          "
        >
          @if (hasFilters()) {
            <app-button variant="outline" size="sm" (click)="resetFilters()">
              Effacer les filtres
            </app-button>
          }
        </app-empty-state>
      } @else {
        <div class="table-scroll" tabindex="0" [class.opacity-60]="list.loading()">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="ariaSort('severity')">
                  <app-sort-header
                    label="Gravité"
                    field="severity"
                    [active]="list.sort() === 'severity'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Alerte</th>
                <th scope="col">Capteur</th>
                <th scope="col">Salle</th>
                <th scope="col" [attr.aria-sort]="ariaSort('created_at')">
                  <app-sort-header
                    label="Créée le"
                    field="created_at"
                    [active]="list.sort() === 'created_at'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('status')">
                  <app-sort-header
                    label="État"
                    field="status"
                    [active]="list.sort() === 'status'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Acquittée</th>
                @if (auth.isStaff()) {
                  <th scope="col" class="text-right">Action</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (alert of list.items(); track alert.id) {
                <tr>
                  <td>
                    <app-badge [tone]="severity(alert)" [dot]="true">
                      {{ alert.severity_display }}
                    </app-badge>
                  </td>
                  <td>
                    <p class="max-w-sm text-sm text-ink">{{ alert.message }}</p>
                    <p class="mt-0.5 text-xs text-muted">{{ alert.rule_detail.name }}</p>
                  </td>
                  <td class="font-medium text-ink">
                    {{ alert.sensor_detail.device_id }}
                  </td>
                  <td>
                    <span class="font-medium text-ink-soft">{{
                      alert.sensor_detail.room_code
                    }}</span>
                    <span class="block text-xs text-muted">{{
                      alert.sensor_detail.room_name
                    }}</span>
                  </td>
                  <td class="whitespace-nowrap" [title]="dateTime(alert.created_at)">
                    {{ relativeTime(alert.created_at) }}
                  </td>
                  <td>
                    <app-badge [tone]="status(alert)">{{ alert.status_display }}</app-badge>
                  </td>
                  <td class="whitespace-nowrap text-muted">
                    {{ alert.acknowledged_at ? dateTime(alert.acknowledged_at) : '—' }}
                  </td>
                  @if (auth.isStaff()) {
                    <td>
                      <div class="flex items-center justify-end">
                        @if (alert.status === 'OPEN') {
                          <app-button
                            variant="outline"
                            size="sm"
                            [loading]="acknowledgingId() === alert.id"
                            (click)="acknowledge(alert)"
                          >
                            <app-icon icon name="check" [size]="14" />
                            Acknowledge
                          </app-button>
                        } @else {
                          <span class="text-xs text-faint">—</span>
                        }
                      </div>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [page]="list.page()"
          [totalPages]="list.totalPages()"
          [total]="list.total()"
          [pageSize]="list.pageSize()"
          [rangeStart]="list.rangeStart()"
          [rangeEnd]="list.rangeEnd()"
          (pageChange)="list.setPage($event)"
          (pageSizeChange)="list.setPageSize($event)"
        />
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertsPageComponent implements OnInit {
  private readonly alerts = inject(AlertsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly notifications = inject(NotificationsService);
  protected readonly auth = inject(AuthService);
  protected readonly lookup = inject(LookupService);

  protected readonly list = new ListState<Alert>((params) => this.alerts.list(params));
  protected readonly statusOptions = ALERT_STATUS_OPTIONS;
  protected readonly severityOptions = ALERT_SEVERITY_OPTIONS;
  protected readonly typeOptions = SENSOR_TYPE_OPTIONS;

  protected readonly acknowledgingId = signal<number | null>(null);

  protected readonly statusValue = computed(() =>
    String(this.list.filters()['status'] ?? ''),
  );
  protected readonly severityValue = computed(() =>
    String(this.list.filters()['severity'] ?? ''),
  );
  protected readonly typeValue = computed(() =>
    String(this.list.filters()['sensor_type'] ?? ''),
  );
  protected readonly roomValue = computed(() =>
    String(this.list.filters()['room'] ?? ''),
  );

  protected readonly hasFilters = computed(
    () =>
      !!this.list.search() ||
      !!this.list.filters()['status'] ||
      !!this.list.filters()['severity'] ||
      !!this.list.filters()['sensor_type'] ||
      !!this.list.filters()['room'],
  );

  ngOnInit(): void {
    this.lookup.loadRooms();
    void this.list.load();
  }

  protected ariaSort(field: string): 'ascending' | 'descending' | 'none' {
    if (this.list.sort() !== field) {
      return 'none';
    }
    return this.list.direction() === 'asc' ? 'ascending' : 'descending';
  }

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('status', value || null);
  }

  protected onSeverityChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('severity', value || null);
  }

  protected onTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('sensor_type', value || null);
  }

  protected onRoomChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('room', value ? Number(value) : null);
  }

  protected resetFilters(): void {
    this.list.resetFilters();
  }

  protected severity(alert: Alert) {
    return severityTone(alert.severity);
  }

  protected status(alert: Alert) {
    return alertStatusTone(alert.status);
  }

  protected async acknowledge(alert: Alert): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Acquitter l’alerte ?',
      message: 'L’alerte sera marquée comme acquittée.',
      details: alert.message,
      confirmLabel: 'Acquitter l’alerte',
      tone: 'primary',
    });
    if (!confirmed) {
      return;
    }

    this.acknowledgingId.set(alert.id);
    this.alerts
      .acknowledge(alert.id)
      .pipe(finalize(() => this.acknowledgingId.set(null)))
      .subscribe({
        next: () => {
          this.toast.success('Alerte acquittée', alert.sensor_detail.device_id);
          this.notifications.refresh();
          void this.list.load();
        },
        error: (error: unknown) => {
          const apiError = ApiError.from(error);
          this.toast.error('Impossible d’acquitter l’alerte', apiError.message);
          void this.list.load();
        },
      });
  }

  protected readonly dateTime = formatDateTime;
  protected readonly relativeTime = relativeTime;
}
