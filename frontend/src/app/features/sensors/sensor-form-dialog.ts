import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { SENSOR_TYPE_OPTIONS, SENSOR_UNIT_DEFAULTS } from '../../core/constants/options';
import { ApiError } from '../../core/models/api-error';
import { Sensor, SensorPayload, SensorType } from '../../core/models/campus.model';
import { LookupService } from '../../core/services/lookup.service';
import { SensorsService } from '../../core/services/sensors.service';
import { ToastService } from '../../core/services/toast.service';
import {
  applyServerErrors,
  markAllAsTouched,
  visibleFieldError,
} from '../../core/utils/form.utils';
import { ButtonComponent } from '../../shared/ui/button/button';
import { FieldComponent } from '../../shared/ui/field/field';
import { InlineAlertComponent } from '../../shared/ui/inline-alert/inline-alert';
import { ModalComponent } from '../../shared/ui/modal/modal';
import { ToggleComponent } from '../../shared/ui/toggle/toggle';

@Component({
  selector: 'app-sensor-form-dialog',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FieldComponent,
    InlineAlertComponent,
    ModalComponent,
    ToggleComponent,
  ],
  template: `
    <app-modal
      [open]="open()"
      [title]="sensor() ? 'Modifier le capteur' : 'Ajouter le capteur'"
      [description]="
        sensor()
          ? 'Modifiez les informations du capteur et la salle associée.'
          : 'Enregistrez un capteur pour que le collecteur puisse lui associer ses mesures.'
      "
      (closed)="closed.emit()"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
        @if (formError()) {
          <app-inline-alert tone="danger">{{ formError() }}</app-inline-alert>
        }

        @if (!lookup.roomsLoading() && lookup.rooms().length === 0) {
          <app-inline-alert tone="warning" title="Aucune salle disponible">
            Créez une salle avant d’enregistrer un capteur.
          </app-inline-alert>
        }

        <div class="grid gap-4 sm:grid-cols-2">
          <app-field
            label="Identifiant de l’appareil"
            forId="sensor-device"
            [required]="true"
            [error]="error('device_id')"
          >
            <input
              id="sensor-device"
              type="text"
              class="field-input"
              formControlName="device_id"
              placeholder="p. ex. temp-a101"
              autocomplete="off"
              spellcheck="false"
            />
          </app-field>

          <app-field
            label="Type de capteur"
            forId="sensor-type"
            [required]="true"
            [error]="error('sensor_type')"
          >
            <select
              id="sensor-type"
              class="field-select"
              formControlName="sensor_type"
              (change)="onTypeChange()"
            >
              @for (option of typeOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </app-field>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-field
            label="Salle"
            forId="sensor-room"
            [required]="true"
            [error]="error('room')"
          >
            <select id="sensor-room" class="field-select" formControlName="room">
              <option [ngValue]="null" disabled>Sélectionnez une salle</option>
              @for (room of lookup.rooms(); track room.id) {
                <option [ngValue]="room.id">{{ room.code }} · {{ room.name }}</option>
              }
            </select>
          </app-field>

          <app-field
            label="Unité"
            forId="sensor-unit"
            hint="Affichée à côté de chaque mesure."
            [error]="error('unit')"
          >
            <input
              id="sensor-unit"
              type="text"
              class="field-input"
              formControlName="unit"
              placeholder="p. ex. °C"
              autocomplete="off"
            />
          </app-field>
        </div>

        <app-toggle formControlName="is_active">
          Le capteur est actif et collecte des mesures
        </app-toggle>
      </form>

      <div footer class="flex w-full items-center justify-end gap-2">
        <app-button variant="outline" (click)="closed.emit()">Annuler</app-button>
        <app-button [loading]="saving()" (click)="submit()">
          {{ sensor() ? 'Enregistrer les modifications' : 'Créer le capteur' }}
        </app-button>
      </div>
    </app-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SensorFormDialogComponent {
  readonly open = input(false);
  readonly sensor = input<Sensor | null>(null);
  readonly saved = output<Sensor>();
  readonly closed = output<void>();

  private readonly sensors = inject(SensorsService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly lookup = inject(LookupService);
  protected readonly typeOptions = SENSOR_TYPE_OPTIONS;

  protected readonly form = this.fb.nonNullable.group({
    device_id: ['', [Validators.required, Validators.maxLength(100)]],
    sensor_type: ['TEMPERATURE' as SensorType, [Validators.required]],
    room: this.fb.control<number | null>(null, [Validators.required]),
    unit: ['', [Validators.maxLength(10)]],
    is_active: [true],
  });

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const sensor = this.sensor();
      untracked(() => this.lookup.loadRooms());
      this.form.reset({
        device_id: sensor?.device_id ?? '',
        sensor_type: sensor?.sensor_type ?? 'TEMPERATURE',
        room: sensor?.room ?? null,
        unit: sensor?.unit ?? SENSOR_UNIT_DEFAULTS.TEMPERATURE,
        is_active: sensor?.is_active ?? true,
      });
      this.formError.set(null);
      this.saving.set(false);
    });
  }

  protected error(field: string): string | null {
    return visibleFieldError(this.form.get(field));
  }

  protected onTypeChange(): void {
    const type = this.form.controls.sensor_type.value;
    const unit = this.form.controls.unit.value.trim();
    if (!unit) {
      this.form.controls.unit.setValue(SENSOR_UNIT_DEFAULTS[type]);
    }
  }

  protected submit(): void {
    if (this.saving()) {
      return;
    }

    this.formError.set(null);
    markAllAsTouched(this.form);
    if (this.form.invalid) {
      return;
    }

    const raw = this.form.getRawValue();
    if (raw.room === null) {
      return;
    }

    const payload: SensorPayload = {
      device_id: raw.device_id.trim(),
      sensor_type: raw.sensor_type,
      room: raw.room,
      unit: raw.unit.trim(),
      is_active: raw.is_active,
    };

    const existing = this.sensor();
    const request = existing
      ? this.sensors.update(existing.id, payload)
      : this.sensors.create(payload);

    this.saving.set(true);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (sensor) => {
        this.toast.success(
          existing ? 'Capteur modifié' : 'Capteur créé',
          `${sensor.device_id} · ${sensor.room_detail.code}`,
        );
        this.saved.emit(sensor);
      },
      error: (error: unknown) => {
        const apiError = ApiError.from(error);
        applyServerErrors(this.form, apiError);
        this.formError.set(apiError.nonFieldMessage ?? apiError.message);
      },
    });
  }
}
