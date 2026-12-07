import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';

import { SENSOR_TYPE_OPTIONS } from '../../core/constants/options';
import { Measurement } from '../../core/models/campus.model';
import { LookupService } from '../../core/services/lookup.service';
import { MeasurementsService } from '../../core/services/measurements.service';
import { formatDateTime, formatMeasurement } from '../../core/utils/format.utils';
import { toIsoEnd, toIsoStart } from '../../core/utils/date.utils';
import { ListState } from '../../core/utils/list-state';
import { sensorTypeIcon } from '../../core/utils/tone.utils';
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
  selector: 'app-measurements-page',
  imports: [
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
      title="Mesures"
      description="Historique des mesures enregistrées par le collecteur IoT."
    />

    <section class="card" aria-label="Mesures">
      <div class="card-header">
        <div class="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap xl:items-center">
          <app-search-input
            class="w-full xl:w-56"
            [value]="list.search()"
            (valueChange)="list.setSearch($event)"
            placeholder="Rechercher un capteur ou une salle…"
            label="Rechercher les mesures"
          />
          <select
            class="field-select w-full xl:w-52"
            [value]="sensorValue()"
            (change)="onSensorChange($event)"
            aria-label="Filtrer par capteur"
          >
            <option value="">Tous les capteurs</option>
            @for (sensor of lookup.sensors(); track sensor.id) {
              <option [value]="sensor.id">
                {{ sensor.device_id }} · {{ sensor.room_detail.code }}
              </option>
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
        </div>
        <p class="text-xs text-muted">
          {{ list.total() }} {{ list.total() === 1 ? 'reading' : 'readings' }}
        </p>
      </div>

      <div class="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3 sm:px-5">
        <label class="flex flex-col gap-1 text-[11px] font-medium text-muted">
          From
          <input
            type="date"
            class="field-input h-9 w-40 text-xs"
            [value]="fromDate()"
            (change)="onFromDate($event)"
          />
        </label>
        <label class="flex flex-col gap-1 text-[11px] font-medium text-muted">
          To
          <input
            type="date"
            class="field-input h-9 w-40 text-xs"
            [value]="toDate()"
            (change)="onToDate($event)"
          />
        </label>
        @if (hasFilters()) {
          <button
            type="button"
            class="h-9 rounded-lg px-3 text-xs font-medium text-muted transition-colors hover:bg-line/40 hover:text-ink"
            (click)="resetFilters()"
          >
            Effacer les filtres
          </button>
        }
      </div>

      @if (list.error()) {
        <app-error-state [error]="list.error()" (retry)="list.load()" />
      } @else if (list.loading() && list.items().length === 0) {
        <div class="space-y-3 p-5">
          @for (row of [1, 2, 3, 4, 5, 6]; track row) {
            <div class="flex items-center gap-4">
              <app-skeleton width="11rem" height="0.9rem" />
              <app-skeleton width="8rem" height="0.9rem" />
              <app-skeleton width="6rem" height="0.9rem" />
              <app-skeleton width="5rem" height="0.9rem" class="ml-auto" />
            </div>
          }
        </div>
      } @else if (list.isEmpty()) {
        <app-empty-state
          icon="chart-line"
          title="Aucune mesure"
          [description]="
            hasFilters()
              ? 'Élargissez la période ou effacez les filtres.'
              : 'Les mesures apparaîtront dès leur réception par le collecteur.'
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
                <th scope="col" [attr.aria-sort]="ariaSort('recorded_at')">
                  <app-sort-header
                    label="Relevée le"
                    field="recorded_at"
                    [active]="list.sort() === 'recorded_at'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Capteur</th>
                <th scope="col">Salle</th>
                <th scope="col">Type</th>
                <th scope="col" [attr.aria-sort]="ariaSort('value')">
                  <app-sort-header
                    label="Valeur"
                    field="value"
                    [active]="list.sort() === 'value'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Reçue le</th>
                <th scope="col">Identifiant du message</th>
              </tr>
            </thead>
            <tbody>
              @for (measurement of list.items(); track measurement.id) {
                <tr>
                  <td class="whitespace-nowrap">
                    {{ dateTime(measurement.recorded_at) }}
                  </td>
                  <td class="font-medium text-ink">
                    {{ measurement.sensor_detail.device_id }}
                  </td>
                  <td>
                    <span class="font-medium text-ink-soft">{{
                      measurement.sensor_detail.room_code
                    }}</span>
                    <span class="block text-xs text-muted">{{
                      measurement.sensor_detail.room_name
                    }}</span>
                  </td>
                  <td>
                    <span class="inline-flex items-center gap-1.5">
                      <app-icon
                        [name]="icon(measurement)"
                        [size]="14"
                        class="text-faint"
                      />
                      {{ measurement.sensor_detail.sensor_type_display }}
                    </span>
                  </td>
                  <td class="font-medium text-ink tabular-nums">
                    {{ value(measurement) }}
                  </td>
                  <td class="whitespace-nowrap text-muted">
                    {{ relativeReceived(measurement) }}
                  </td>
                  <td>
                    <span
                      class="block max-w-40 truncate font-mono text-[11px] text-muted"
                      [title]="measurement.message_id"
                      >{{ measurement.message_id }}</span
                    >
                  </td>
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
export class MeasurementsPageComponent implements OnInit {
  private readonly measurements = inject(MeasurementsService);
  protected readonly lookup = inject(LookupService);

  protected readonly list = new ListState<Measurement>((params) =>
    this.measurements.list(params),
  );
  protected readonly typeOptions = SENSOR_TYPE_OPTIONS;

  protected readonly fromDate = signal('');
  protected readonly toDate = signal('');

  protected readonly sensorValue = computed(() =>
    String(this.list.filters()['sensor'] ?? ''),
  );
  protected readonly roomValue = computed(() =>
    String(this.list.filters()['room'] ?? ''),
  );
  protected readonly typeValue = computed(() =>
    String(this.list.filters()['sensor_type'] ?? ''),
  );

  protected readonly hasFilters = computed(
    () =>
      !!this.list.search() ||
      !!this.list.filters()['sensor'] ||
      !!this.list.filters()['room'] ||
      !!this.list.filters()['sensor_type'] ||
      !!this.list.filters()['recorded_after'] ||
      !!this.list.filters()['recorded_before'],
  );

  ngOnInit(): void {
    this.lookup.loadRooms();
    this.lookup.loadSensors();
    void this.list.load();
  }

  protected ariaSort(field: string): 'ascending' | 'descending' | 'none' {
    if (this.list.sort() !== field) {
      return 'none';
    }
    return this.list.direction() === 'asc' ? 'ascending' : 'descending';
  }

  protected onSensorChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('sensor', value ? Number(value) : null);
  }

  protected onRoomChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('room', value ? Number(value) : null);
  }

  protected onTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('sensor_type', value || null);
  }

  protected onFromDate(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.fromDate.set(value);
    this.list.setFilter('recorded_after', toIsoStart(value) ?? null);
  }

  protected onToDate(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.toDate.set(value);
    this.list.setFilter('recorded_before', toIsoEnd(value) ?? null);
  }

  protected resetFilters(): void {
    this.fromDate.set('');
    this.toDate.set('');
    this.list.resetFilters();
  }

  protected icon(measurement: Measurement) {
    return sensorTypeIcon(measurement.sensor_detail.sensor_type);
  }

  protected value(measurement: Measurement): string {
    return formatMeasurement(
      measurement.value,
      measurement.sensor_detail.unit,
    );
  }

  protected relativeReceived(measurement: Measurement): string {
    const date = new Date(measurement.received_at);
    if (Number.isNaN(date.getTime())) {
      return '—';
    }
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  protected readonly dateTime = formatDateTime;
}
