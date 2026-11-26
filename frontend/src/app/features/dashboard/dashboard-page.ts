import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import {
  Alert,
  DashboardData,
  DashboardStats,
  Measurement,
  SensorOverview,
} from '../../core/models/campus.model';
import { DashboardService } from '../../core/services/dashboard.service';
import {
  formatDateTime,
  formatMeasurement,
  formatNumber,
} from '../../core/utils/format.utils';
import { formatHour, relativeTime } from '../../core/utils/date.utils';
import { alertStatusTone, sensorTypeIcon } from '../../core/utils/tone.utils';
import { BadgeComponent } from '../../shared/ui/badge/badge';
import { ButtonComponent } from '../../shared/ui/button/button';
import { ButtonLinkComponent } from '../../shared/ui/button/button-link';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state';
import { IconComponent } from '../../shared/ui/icon/icon';
import { PageHeaderComponent } from '../../shared/ui/page-header/page-header';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton';
import { StatCardComponent } from '../../shared/ui/stat-card/stat-card';

@Component({
  selector: 'app-dashboard-page',
  imports: [
    BadgeComponent,
    ButtonComponent,
    ButtonLinkComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    IconComponent,
    PageHeaderComponent,
    RouterLink,
    SkeletonComponent,
    StatCardComponent,
  ],
  template: `
    <app-page-header
      title="Overview"
      description="Live environment health and current operational activity."
    >
      <app-button variant="outline" [loading]="loading()" (click)="load()">
        <app-icon icon name="refresh-cw" [size]="16" />
        Refresh
      </app-button>
      <app-button-link routerLink="/monitoring">
        <app-icon icon name="activity" [size]="16" />
        Open monitoring
      </app-button-link>
    </app-page-header>

    @if (error() && !data()) {
      <div class="card">
        <app-error-state [error]="error()" (retry)="load()" />
      </div>
    } @else if (!data()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        @for (item of [1, 2, 3, 4]; track item) {
          <div class="card p-5">
            <app-skeleton width="45%" height="0.75rem" />
            <app-skeleton width="30%" height="1.75rem" class="mt-4" />
            <app-skeleton width="55%" height="0.7rem" class="mt-2" />
          </div>
        }
      </div>
      <div class="mt-4 grid gap-4 xl:grid-cols-3">
        <div class="card p-5 xl:col-span-2">
          <app-skeleton width="30%" height="0.9rem" />
          <app-skeleton width="100%" height="11rem" class="mt-5" />
        </div>
        <div class="card p-5">
          <app-skeleton width="40%" height="0.9rem" />
          <div class="mt-5 space-y-4">
            @for (row of [1, 2, 3, 4]; track row) {
              <div class="flex gap-3">
                <app-skeleton width="0.5rem" height="0.5rem" [circle]="true" />
                <div class="flex-1">
                  <app-skeleton width="90%" height="0.7rem" />
                  <app-skeleton width="55%" height="0.65rem" class="mt-2" />
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    } @else {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <app-stat-card
          label="Active rooms"
          [value]="statValue('active_rooms')"
          icon="door-open"
          tone="brand"
        >
          {{ stat('total_rooms') }} registered rooms
        </app-stat-card>
        <app-stat-card
          label="Active sensors"
          [value]="statValue('active_sensors')"
          icon="radio"
          tone="info"
        >
          {{ stat('total_sensors') }} devices registered
        </app-stat-card>
        <app-stat-card
          label="Measurements"
          [value]="statValue('total_measurements')"
          icon="chart-line"
          tone="success"
        >
          Historical readings stored
        </app-stat-card>
        <app-stat-card
          label="Active alerts"
          [value]="statValue('active_alerts')"
          icon="bell"
          [tone]="stat('active_alerts') > 0 ? 'danger' : 'success'"
        >
          {{ stat('open_alerts') }} open · {{ stat('acknowledged_alerts') }} acknowledged
        </app-stat-card>
      </div>

      <div class="mt-4 grid gap-4 xl:grid-cols-3">
        <section class="card xl:col-span-2" aria-labelledby="activity-title">
          <div class="card-header">
            <div>
              <h2 id="activity-title" class="section-title">Measurement activity</h2>
              <p class="mt-0.5 text-xs text-muted">
                Readings received over the last 24 hours
              </p>
            </div>
            <div class="text-right">
              <p class="text-lg font-semibold tracking-tight text-ink tabular-nums">
                {{ activityTotal() }}
              </p>
              <p class="text-[11px] text-muted">total readings</p>
            </div>
          </div>
          <div class="card-body">
            <div
              class="flex h-44 items-end gap-1 sm:gap-1.5"
              role="img"
              [attr.aria-label]="
                'Hourly measurement volume for the last 24 hours. Peak of ' +
                activityMax() +
                ' readings per hour.'
              "
            >
              @for (bar of bars(); track bar.hour) {
                <div class="group flex h-full flex-1 flex-col justify-end">
                  <div
                    class="rounded-t-[3px] bg-brand-500/75 transition-colors group-hover:bg-brand-600"
                    [style.height.%]="bar.height"
                    [title]="bar.label + ' — ' + bar.count + ' readings'"
                  ></div>
                </div>
              }
            </div>
            @if (bars().length) {
              <div class="mt-2 flex justify-between text-[10px] text-faint">
                <span>{{ bars()[0].label }}</span>
                <span class="hidden sm:inline">{{ bars()[6].label }}</span>
                <span class="hidden sm:inline">{{ bars()[12].label }}</span>
                <span class="hidden sm:inline">{{ bars()[18].label }}</span>
                <span>{{ bars()[bars().length - 1].label }}</span>
              </div>
            }
          </div>
        </section>

        <section class="card flex flex-col" aria-labelledby="recent-alerts-title">
          <div class="card-header">
            <div>
              <h2 id="recent-alerts-title" class="section-title">Recent alerts</h2>
              <p class="mt-0.5 text-xs text-muted">Newest evaluated conditions</p>
            </div>
            <a
              routerLink="/alerts"
              class="text-xs font-medium text-brand-600 transition-colors hover:text-brand-700"
              >View all</a
            >
          </div>

          @if (recentAlerts().length) {
            <ul class="flex-1 divide-y divide-line">
              @for (alert of recentAlerts(); track alert.id) {
                <li class="flex items-start gap-3 px-5 py-3.5">
                  <span
                    [class]="severityDot(alert)"
                    aria-hidden="true"
                  ></span>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-medium text-ink">{{ alert.message }}</p>
                    <p class="mt-0.5 text-xs text-muted">
                      {{ alert.sensor_detail.device_id }} ·
                      {{ relativeTime(alert.created_at) }}
                    </p>
                  </div>
                  <app-badge [tone]="statusTone(alert)">{{ alert.status_display }}</app-badge>
                </li>
              }
            </ul>
          } @else {
            <app-empty-state
              icon="check-circle"
              title="No alerts yet"
              description="Incoming readings are being evaluated normally."
            />
          }
        </section>
      </div>

      <section class="card mt-4" aria-labelledby="sensor-status-title">
        <div class="card-header">
          <div>
            <h2 id="sensor-status-title" class="section-title">Sensor status</h2>
            <p class="mt-0.5 text-xs text-muted">
              Active devices and their latest reported reading
            </p>
          </div>
          <a
            routerLink="/sensors"
            class="text-xs font-medium text-brand-600 transition-colors hover:text-brand-700"
            >Manage sensors</a
          >
        </div>

        @if (sensors().length) {
          <div class="table-scroll" tabindex="0">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Room</th>
                  <th scope="col">Type</th>
                  <th scope="col">Latest reading</th>
                  <th scope="col">Last seen</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (sensor of sensors(); track sensor.id) {
                  <tr>
                    <td class="font-medium text-ink">{{ sensor.device_id }}</td>
                    <td>
                      <span class="font-medium text-ink-soft">{{ sensor.room_code }}</span>
                      <span class="block text-xs text-muted">{{ sensor.room_name }}</span>
                    </td>
                    <td>
                      <span class="inline-flex items-center gap-1.5">
                        <app-icon
                          [name]="sensorIcon(sensor)"
                          [size]="14"
                          class="text-faint"
                        />
                        {{ sensor.sensor_type_display }}
                      </span>
                    </td>
                    <td class="font-medium text-ink tabular-nums">
                      {{ reading(sensor) }}
                    </td>
                    <td [title]="dateTime(sensor.last_seen_at)">
                      {{ relativeTime(sensor.last_seen_at) }}
                    </td>
                    <td>
                      <app-badge [tone]="sensor.is_active ? 'success' : 'neutral'" [dot]="true">
                        {{ sensor.is_active ? 'Active' : 'Inactive' }}
                      </app-badge>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <app-empty-state
            icon="radio"
            title="No active sensors"
            description="Register a device to begin collecting telemetry."
          />
        }
      </section>

      <section class="card mt-4" aria-labelledby="recent-measurements-title">
        <div class="card-header">
          <div>
            <h2 id="recent-measurements-title" class="section-title">
              Recent measurements
            </h2>
            <p class="mt-0.5 text-xs text-muted">Latest telemetry saved by the collector</p>
          </div>
          <a
            routerLink="/measurements"
            class="text-xs font-medium text-brand-600 transition-colors hover:text-brand-700"
            >View history</a
          >
        </div>

        @if (recentMeasurements().length) {
          <div class="table-scroll" tabindex="0">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Recorded</th>
                  <th scope="col">Sensor</th>
                  <th scope="col">Room</th>
                  <th scope="col">Value</th>
                  <th scope="col">Received</th>
                </tr>
              </thead>
              <tbody>
                @for (measurement of recentMeasurements(); track measurement.id) {
                  <tr>
                    <td class="whitespace-nowrap">
                      {{ dateTime(measurement.recorded_at) }}
                    </td>
                    <td class="font-medium text-ink">
                      {{ measurement.sensor_detail.device_id }}
                    </td>
                    <td>
                      {{ measurement.sensor_detail.room_code }} ·
                      {{ measurement.sensor_detail.room_name }}
                    </td>
                    <td class="font-medium text-ink tabular-nums">
                      {{ value(measurement) }}
                    </td>
                    <td>{{ relativeTime(measurement.received_at) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <app-empty-state
            icon="chart-line"
            title="No measurements yet"
            description="Sensor readings will appear once the collector receives them."
          />
        }
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  private readonly dashboard = inject(DashboardService);

  protected readonly data = signal<DashboardData | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly bars = computed(() => {
    const activity = this.data()?.activity ?? [];
    const max = Math.max(1, ...activity.map((point) => point.count));
    return activity.map((point) => ({
      hour: point.hour,
      count: point.count,
      label: formatHour(point.hour),
      height:
        point.count === 0 ? 2 : Math.max(6, Math.round((point.count / max) * 100)),
    }));
  });

  protected readonly activityMax = computed(() =>
    Math.max(1, ...(this.data()?.activity ?? []).map((point) => point.count)),
  );

  protected readonly activityTotal = computed(() =>
    (this.data()?.activity ?? []).reduce((total, point) => total + point.count, 0),
  );

  protected readonly recentAlerts = computed(() => this.data()?.recent_alerts ?? []);
  protected readonly recentMeasurements = computed(
    () => this.data()?.recent_measurements ?? [],
  );
  protected readonly sensors = computed(() => (this.data()?.sensors ?? []).slice(0, 8));

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await firstValueFrom(this.dashboard.get());
      this.data.set(data);
    } catch (error) {
      this.error.set(ApiError.from(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected stat(key: keyof DashboardStats): number {
    return this.data()?.stats[key] ?? 0;
  }

  protected statValue(key: keyof DashboardStats): string {
    return formatNumber(this.stat(key));
  }

  protected severityDot(alert: Alert): string {
    const color =
      alert.severity === 'CRITICAL'
        ? 'bg-danger-500'
        : alert.severity === 'WARNING'
          ? 'bg-warning-500'
          : 'bg-info-500';
    return `mt-1.5 size-2 shrink-0 rounded-full ${color}`;
  }

  protected statusTone(alert: Alert) {
    return alertStatusTone(alert.status);
  }

  protected sensorIcon(sensor: SensorOverview) {
    return sensorTypeIcon(sensor.sensor_type);
  }

  protected reading(sensor: SensorOverview): string {
    return formatMeasurement(sensor.latest_value, sensor.unit);
  }

  protected value(measurement: Measurement): string {
    return formatMeasurement(measurement.value, measurement.sensor_detail.unit);
  }

  protected dateTime(value: string | null): string {
    return formatDateTime(value);
  }

  protected readonly relativeTime = relativeTime;
}
