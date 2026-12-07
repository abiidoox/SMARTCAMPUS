import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { SENSOR_TYPE_OPTIONS } from '../../core/constants/options';
import { ApiError } from '../../core/models/api-error';
import { Tone } from '../../core/models/api.model';
import { Sensor } from '../../core/models/campus.model';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { LookupService } from '../../core/services/lookup.service';
import { SensorsService } from '../../core/services/sensors.service';
import { ToastService } from '../../core/services/toast.service';
import { formatDateTime } from '../../core/utils/format.utils';
import { isStale, relativeTime } from '../../core/utils/date.utils';
import { ListState } from '../../core/utils/list-state';
import { sensorTypeIcon } from '../../core/utils/tone.utils';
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
import { SensorFormDialogComponent } from './sensor-form-dialog';

interface SensorStatus {
  label: string;
  tone: Tone;
}

@Component({
  selector: 'app-sensors-page',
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
    SensorFormDialogComponent,
  ],
  template: `
    <app-page-header
      title="Capteurs"
      description="Capteurs enregistrés, salles associées et dates des dernières mesures."
    >
      @if (auth.isStaff()) {
        <app-button (click)="openCreate()">
          <app-icon icon name="plus" [size]="16" />
          Ajouter le capteur
        </app-button>
      }
    </app-page-header>

    <section class="card" aria-label="Capteurs">
      <div class="card-header">
        <div class="grid w-full grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <app-search-input
            class="w-full sm:w-56"
            [value]="list.search()"
            (valueChange)="list.setSearch($event)"
            placeholder="Rechercher les appareils…"
            label="Rechercher les capteurs"
          />
          <select
            class="field-select w-full sm:w-44"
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
            class="field-select w-full sm:w-40"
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
            class="field-select w-full sm:w-36"
            [value]="statusValue()"
            (change)="onStatusChange($event)"
            aria-label="Filtrer par état"
          >
            <option value="">Tous les états</option>
            <option value="true">Actif</option>
            <option value="false">Inactif</option>
          </select>
        </div>
        <p class="text-xs text-muted">
          {{ list.total() }} {{ list.total() === 1 ? 'sensor' : 'sensors' }}
        </p>
      </div>

      @if (list.error()) {
        <app-error-state [error]="list.error()" (retry)="list.load()" />
      } @else if (list.loading() && list.items().length === 0) {
        <div class="space-y-3 p-5">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="flex items-center gap-4">
              <app-skeleton width="10rem" height="0.9rem" />
              <app-skeleton width="8rem" height="0.9rem" />
              <app-skeleton width="6rem" height="0.9rem" />
              <app-skeleton width="4rem" height="0.9rem" class="ml-auto" />
            </div>
          }
        </div>
      } @else if (list.isEmpty()) {
        <app-empty-state
          icon="radio"
          title="Aucun capteur"
          [description]="
            hasFilters()
              ? 'Modifiez la recherche ou les filtres.'
              : 'Enregistrez un premier capteur pour commencer la collecte.'
          "
        >
          @if (auth.isStaff()) {
            <app-button size="sm" (click)="openCreate()">
              <app-icon icon name="plus" [size]="15" />
              Ajouter le capteur
            </app-button>
          }
        </app-empty-state>
      } @else {
        <div class="table-scroll" tabindex="0" [class.opacity-60]="list.loading()">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="ariaSort('device_id')">
                  <app-sort-header
                    label="Appareil"
                    field="device_id"
                    [active]="list.sort() === 'device_id'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('room__code')">
                  <app-sort-header
                    label="Salle"
                    field="room__code"
                    [active]="list.sort() === 'room__code'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('sensor_type')">
                  <app-sort-header
                    label="Type"
                    field="sensor_type"
                    [active]="list.sort() === 'sensor_type'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('last_seen_at')">
                  <app-sort-header
                    label="Dernier signal"
                    field="last_seen_at"
                    [active]="list.sort() === 'last_seen_at'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">État</th>
                @if (auth.isStaff()) {
                  <th scope="col" class="text-right">Actions</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (sensor of list.items(); track sensor.id) {
                <tr>
                  <td>
                    <span class="block font-medium text-ink">{{ sensor.device_id }}</span>
                    <span class="block text-xs text-muted">Unit: {{ sensor.unit }}</span>
                  </td>
                  <td>
                    <span class="block font-medium text-ink-soft">{{
                      sensor.room_detail.code
                    }}</span>
                    <span class="block text-xs text-muted">{{ sensor.room_detail.name }}</span>
                  </td>
                  <td>
                    <span class="inline-flex items-center gap-1.5">
                      <app-icon
                        [name]="icon(sensor)"
                        [size]="14"
                        class="text-faint"
                      />
                      {{ sensor.sensor_type_display }}
                    </span>
                  </td>
                  <td [title]="dateTime(sensor.last_seen_at)">
                    {{ relativeTime(sensor.last_seen_at) }}
                  </td>
                  <td>
                    <app-badge [tone]="status(sensor).tone" [dot]="true">
                      {{ status(sensor).label }}
                    </app-badge>
                  </td>
                  @if (auth.isStaff()) {
                    <td>
                      <div class="flex items-center justify-end gap-1">
                        <app-button
                          variant="ghost"
                          size="sm"
                          [iconOnly]="true"
                          ariaLabel="Modifier le capteur"
                          title="Modifier le capteur"
                          (click)="openEdit(sensor)"
                        >
                          <app-icon name="pencil" [size]="15" />
                        </app-button>
                        @if (sensor.is_active) {
                          <app-button
                            variant="danger-ghost"
                            size="sm"
                            [iconOnly]="true"
                            ariaLabel="Désactiver le capteur"
                            title="Désactiver le capteur"
                            [loading]="deactivatingId() === sensor.id"
                            (click)="deactivate(sensor)"
                          >
                            <app-icon name="wifi-off" [size]="15" />
                          </app-button>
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

    <app-sensor-form-dialog
      [open]="dialogOpen()"
      [sensor]="editing()"
      (saved)="onSaved()"
      (closed)="dialogOpen.set(false)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SensorsPageComponent implements OnInit {
  private readonly sensors = inject(SensorsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly lookup = inject(LookupService);

  protected readonly list = new ListState<Sensor>((params) => this.sensors.list(params));
  protected readonly typeOptions = SENSOR_TYPE_OPTIONS;

  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<Sensor | null>(null);
  protected readonly deactivatingId = signal<number | null>(null);

  protected readonly roomValue = computed(() =>
    String(this.list.filters()['room'] ?? ''),
  );
  protected readonly typeValue = computed(() =>
    String(this.list.filters()['sensor_type'] ?? ''),
  );
  protected readonly statusValue = computed(() => {
    const value = this.list.filters()['is_active'];
    return value === true ? 'true' : value === false ? 'false' : '';
  });

  protected readonly hasFilters = computed(
    () =>
      !!this.list.search() ||
      !!this.list.filters()['room'] ||
      !!this.list.filters()['sensor_type'] ||
      this.list.filters()['is_active'] !== undefined,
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

  protected onRoomChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('room', value ? Number(value) : null);
  }

  protected onTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('sensor_type', value || null);
  }

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('is_active', value === '' ? null : value === 'true');
  }

  protected icon(sensor: Sensor) {
    return sensorTypeIcon(sensor.sensor_type);
  }

  protected status(sensor: Sensor): SensorStatus {
    if (!sensor.is_active) {
      return { label: 'Inactif', tone: 'neutral' };
    }
    if (!sensor.last_seen_at) {
      return { label: 'Aucune mesure', tone: 'neutral' };
    }
    if (isStale(sensor.last_seen_at)) {
      return { label: 'Stale', tone: 'warning' };
    }
    return { label: 'Actif', tone: 'success' };
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  protected openEdit(sensor: Sensor): void {
    this.editing.set(sensor);
    this.dialogOpen.set(true);
  }

  protected onSaved(): void {
    const wasEditing = this.editing() !== null;
    this.dialogOpen.set(false);
    this.lookup.loadSensors(true);
    if (wasEditing) {
      void this.list.load();
    } else {
      this.list.resetFilters();
    }
  }

  protected async deactivate(sensor: Sensor): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Désactiver le capteur ?',
      message: `“${sensor.device_id}” will stop reporting new readings.`,
      details:
        'Les mesures et l’historique des alertes sont conservés. Vous pourrez réactiver le capteur en modifiant sa fiche.',
      confirmLabel: 'Désactiver le capteur',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    this.deactivatingId.set(sensor.id);
    this.sensors
      .deactivate(sensor.id)
      .pipe(finalize(() => this.deactivatingId.set(null)))
      .subscribe({
        next: (updated) => {
          this.toast.success('Capteur désactivé', updated.device_id);
          this.lookup.loadSensors(true);
          void this.list.load();
        },
        error: (error: unknown) => {
          const apiError = ApiError.from(error);
          this.toast.error('Impossible de désactiver le capteur', apiError.message);
        },
      });
  }

  protected readonly dateTime = formatDateTime;
  protected readonly relativeTime = relativeTime;
}
