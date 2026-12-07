import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import {
  ALERT_SEVERITY_OPTIONS,
  CONDITION_TYPE_OPTIONS,
  SENSOR_TYPE_OPTIONS,
} from '../../core/constants/options';
import { ApiError } from '../../core/models/api-error';
import {
  AlertConditionType,
  AlertRule,
  AlertRulePayload,
  AlertSeverity,
  SensorType,
} from '../../core/models/campus.model';
import { AlertRulesService } from '../../core/services/alert-rules.service';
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
  selector: 'app-alert-rule-form-dialog',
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
      [title]="rule() ? 'Modifier la règle d’alerte' : 'Ajouter la règle d’alerte'"
      [description]="
        rule()
          ? 'Modifiez la condition évaluée à la réception des mesures.'
          : 'Définissez la condition qui déclenche une alerte.'
      "
      size="lg"
      (closed)="closed.emit()"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
        @if (formError()) {
          <app-inline-alert tone="danger">{{ formError() }}</app-inline-alert>
        }

        <app-field
          label="Nom de la règle"
          forId="rule-name"
          [required]="true"
          [error]="error('name')"
        >
          <input
            id="rule-name"
            type="text"
            class="field-input"
            formControlName="name"
            placeholder="p. ex. Temperature above 28 °C"
            autocomplete="off"
          />
        </app-field>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-field
            label="Type de capteur"
            forId="rule-sensor-type"
            [required]="true"
            [error]="error('sensor_type')"
          >
            <select
              id="rule-sensor-type"
              class="field-select"
              formControlName="sensor_type"
            >
              @for (option of sensorTypeOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </app-field>

          <app-field
            label="Condition"
            forId="rule-condition"
            [required]="true"
            [error]="error('condition_type')"
          >
            <select
              id="rule-condition"
              class="field-select"
              formControlName="condition_type"
              (change)="onConditionChange($event)"
            >
              @for (option of conditionOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </app-field>
        </div>

        @if (condition() === 'THRESHOLD') {
          <div class="grid gap-4 sm:grid-cols-2">
            <app-field
              label="Valeur minimale"
              forId="rule-min"
              hint="Laissez vide pour ne fixer aucune limite inférieure."
              [error]="error('min_value')"
            >
              <input
                id="rule-min"
                type="number"
                class="field-input"
                formControlName="min_value"
                step="0.01"
              />
            </app-field>

            <app-field
              label="Valeur maximale"
              forId="rule-max"
              hint="Laissez vide pour ne fixer aucune limite supérieure."
              [error]="error('max_value')"
            >
              <input
                id="rule-max"
                type="number"
                class="field-input"
                formControlName="max_value"
                step="0.01"
              />
            </app-field>
          </div>
        } @else {
          <app-inline-alert tone="info" title="Condition de capacité">
            Les mesures d’occupation sont comparées à la capacité de la salle associée
            au capteur. No numeric threshold is required.
          </app-inline-alert>
        }

        <app-field
          label="Gravité"
          forId="rule-severity"
          [required]="true"
          [error]="error('severity')"
        >
          <select id="rule-severity" class="field-select" formControlName="severity">
            @for (option of severityOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </app-field>

        <app-toggle formControlName="is_active">
          La règle est active et s’applique aux nouvelles mesures
        </app-toggle>
      </form>

      <div footer class="flex w-full items-center justify-end gap-2">
        <app-button variant="outline" (click)="closed.emit()">Annuler</app-button>
        <app-button [loading]="saving()" (click)="submit()">
          {{ rule() ? 'Enregistrer les modifications' : 'Créer la règle' }}
        </app-button>
      </div>
    </app-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertRuleFormDialogComponent {
  readonly open = input(false);
  readonly rule = input<AlertRule | null>(null);
  readonly saved = output<AlertRule>();
  readonly closed = output<void>();

  private readonly rules = inject(AlertRulesService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly sensorTypeOptions = SENSOR_TYPE_OPTIONS;
  protected readonly conditionOptions = CONDITION_TYPE_OPTIONS;
  protected readonly severityOptions = ALERT_SEVERITY_OPTIONS;

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    sensor_type: ['TEMPERATURE' as SensorType, [Validators.required]],
    condition_type: ['THRESHOLD' as AlertConditionType, [Validators.required]],
    min_value: this.fb.control<number | null>(null),
    max_value: this.fb.control<number | null>(null),
    severity: ['WARNING' as AlertSeverity, [Validators.required]],
    is_active: [true],
  });

  protected readonly condition = signal<AlertConditionType>('THRESHOLD');
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const rule = this.rule();
      this.form.reset({
        name: rule?.name ?? '',
        sensor_type: rule?.sensor_type ?? 'TEMPERATURE',
        condition_type: rule?.condition_type ?? 'THRESHOLD',
        min_value: rule?.min_value !== null && rule?.min_value !== undefined
          ? Number(rule.min_value)
          : null,
        max_value: rule?.max_value !== null && rule?.max_value !== undefined
          ? Number(rule.max_value)
          : null,
        severity: rule?.severity ?? 'WARNING',
        is_active: rule?.is_active ?? true,
      });
      this.condition.set(rule?.condition_type ?? 'THRESHOLD');
      this.formError.set(null);
      this.saving.set(false);
    });
  }

  protected error(field: string): string | null {
    return visibleFieldError(this.form.get(field));
  }

  protected onConditionChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as AlertConditionType;
    this.condition.set(value);
    if (value === 'ROOM_CAPACITY') {
      this.form.controls.min_value.setValue(null);
      this.form.controls.max_value.setValue(null);
      this.form.controls.sensor_type.setValue('OCCUPANCY');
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
    const min = raw.min_value === null ? null : Number(raw.min_value);
    const max = raw.max_value === null ? null : Number(raw.max_value);

    if (raw.condition_type === 'ROOM_CAPACITY') {
      if (raw.sensor_type !== 'OCCUPANCY') {
        this.formError.set('Les règles de capacité s’appliquent uniquement aux capteurs d’occupation.');
        return;
      }
    } else {
      if (min === null && max === null) {
        this.formError.set('Indiquez un seuil minimal ou maximal.');
        return;
      }
      if (min !== null && max !== null && min > max) {
        this.formError.set('Le seuil minimal ne doit pas dépasser le seuil maximal.');
        return;
      }
    }

    const payload: AlertRulePayload = {
      name: raw.name.trim(),
      sensor_type: raw.sensor_type,
      condition_type: raw.condition_type,
      min_value: raw.condition_type === 'ROOM_CAPACITY' ? null : min,
      max_value: raw.condition_type === 'ROOM_CAPACITY' ? null : max,
      severity: raw.severity,
      is_active: raw.is_active,
    };

    const existing = this.rule();
    const request = existing
      ? this.rules.update(existing.id, payload)
      : this.rules.create(payload);

    this.saving.set(true);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (rule) => {
        this.toast.success(
          existing ? 'Règle d’alerte modifiée' : 'Règle d’alerte créée',
          rule.name,
        );
        this.saved.emit(rule);
      },
      error: (error: unknown) => {
        const apiError = ApiError.from(error);
        applyServerErrors(this.form, apiError);
        this.formError.set(apiError.nonFieldMessage ?? apiError.message);
      },
    });
  }
}
