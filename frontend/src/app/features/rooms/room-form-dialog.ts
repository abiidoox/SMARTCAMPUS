import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import { Room, RoomPayload } from '../../core/models/campus.model';
import { RoomsService } from '../../core/services/rooms.service';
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
  selector: 'app-room-form-dialog',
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
      [title]="room() ? 'Edit room' : 'Add room'"
      [description]="
        room()
          ? 'Update the room details used across sensors and resources.'
          : 'Register a physical space for sensors and campus resources.'
      "
      (closed)="closed.emit()"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
        @if (formError()) {
          <app-inline-alert tone="danger">{{ formError() }}</app-inline-alert>
        }

        <div class="grid gap-4 sm:grid-cols-2">
          <app-field
            label="Room code"
            forId="room-code"
            [required]="true"
            [error]="error('code')"
          >
            <input
              id="room-code"
              type="text"
              class="field-input"
              formControlName="code"
              placeholder="e.g. A-101"
              autocomplete="off"
            />
          </app-field>

          <app-field
            label="Building"
            forId="room-building"
            [required]="true"
            [error]="error('building')"
          >
            <input
              id="room-building"
              type="text"
              class="field-input"
              formControlName="building"
              placeholder="e.g. Main building"
              autocomplete="off"
            />
          </app-field>
        </div>

        <app-field
          label="Room name"
          forId="room-name"
          [required]="true"
          [error]="error('name')"
        >
          <input
            id="room-name"
            type="text"
            class="field-input"
            formControlName="name"
            placeholder="e.g. Computer lab 1"
            autocomplete="off"
          />
        </app-field>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-field
            label="Floor"
            forId="room-floor"
            hint="Use 0 for the ground floor."
            [error]="error('floor')"
          >
            <input
              id="room-floor"
              type="number"
              class="field-input"
              formControlName="floor"
              step="1"
            />
          </app-field>

          <app-field
            label="Capacity"
            forId="room-capacity"
            hint="Maximum number of occupants."
            [error]="error('capacity')"
          >
            <input
              id="room-capacity"
              type="number"
              class="field-input"
              formControlName="capacity"
              min="0"
              step="1"
            />
          </app-field>
        </div>

        <app-toggle formControlName="is_active">
          Room is active and available for sensors
        </app-toggle>
      </form>

      <div footer class="flex w-full items-center justify-end gap-2">
        <app-button variant="outline" (click)="closed.emit()">Cancel</app-button>
        <app-button [loading]="saving()" (click)="submit()">
          {{ room() ? 'Save changes' : 'Create room' }}
        </app-button>
      </div>
    </app-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomFormDialogComponent {
  readonly open = input(false);
  readonly room = input<Room | null>(null);
  readonly saved = output<Room>();
  readonly closed = output<void>();

  private readonly rooms = inject(RoomsService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(20)]],
    name: ['', [Validators.required, Validators.maxLength(100)]],
    building: ['', [Validators.required, Validators.maxLength(100)]],
    floor: [0, [Validators.required]],
    capacity: [1, [Validators.required, Validators.min(0)]],
    is_active: [true],
  });

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const room = this.room();
      this.form.reset({
        code: room?.code ?? '',
        name: room?.name ?? '',
        building: room?.building ?? '',
        floor: room?.floor ?? 0,
        capacity: room?.capacity ?? 1,
        is_active: room?.is_active ?? true,
      });
      this.formError.set(null);
      this.saving.set(false);
    });
  }

  protected error(field: string): string | null {
    return visibleFieldError(this.form.get(field));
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
    const payload: RoomPayload = {
      code: raw.code.trim(),
      name: raw.name.trim(),
      building: raw.building.trim(),
      floor: Number(raw.floor),
      capacity: Number(raw.capacity),
      is_active: raw.is_active,
    };

    const existing = this.room();
    const request = existing
      ? this.rooms.update(existing.id, payload)
      : this.rooms.create(payload);

    this.saving.set(true);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (room) => {
        this.toast.success(
          existing ? 'Room updated' : 'Room created',
          `${room.code} · ${room.name}`,
        );
        this.saved.emit(room);
      },
      error: (error: unknown) => {
        const apiError = ApiError.from(error);
        applyServerErrors(this.form, apiError);
        this.formError.set(apiError.nonFieldMessage ?? apiError.message);
      },
    });
  }
}
