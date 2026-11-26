import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { RESOURCE_CATEGORY_OPTIONS } from '../../core/constants/options';
import { ApiError } from '../../core/models/api-error';
import {
  EducationalResource,
  EducationalResourcePayload,
  ResourceCategory,
} from '../../core/models/campus.model';
import { LookupService } from '../../core/services/lookup.service';
import { ResourcesService } from '../../core/services/resources.service';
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
  selector: 'app-resource-form-dialog',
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
      [title]="resource() ? 'Edit resource' : 'Add resource'"
      [description]="
        resource()
          ? 'Update the resource details and availability.'
          : 'Add a book, equipment or digital resource to the campus directory.'
      "
      size="lg"
      (closed)="closed.emit()"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
        @if (formError()) {
          <app-inline-alert tone="danger">{{ formError() }}</app-inline-alert>
        }

        <app-field
          label="Title"
          forId="resource-title"
          [required]="true"
          [error]="error('title')"
        >
          <input
            id="resource-title"
            type="text"
            class="field-input"
            formControlName="title"
            placeholder="e.g. Introduction to Algorithms"
            autocomplete="off"
          />
        </app-field>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-field
            label="Category"
            forId="resource-category"
            [required]="true"
            [error]="error('category')"
          >
            <select id="resource-category" class="field-select" formControlName="category">
              @for (option of categoryOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </app-field>

          <app-field label="Room" forId="resource-room" [error]="error('room')">
            <select id="resource-room" class="field-select" formControlName="room">
              <option [ngValue]="null">No room assigned</option>
              @for (room of lookup.rooms(); track room.id) {
                <option [ngValue]="room.id">{{ room.code }} · {{ room.name }}</option>
              }
            </select>
          </app-field>
        </div>

        <app-field
          label="Location"
          forId="resource-location"
          hint="Shelf, cabinet or physical access point."
          [error]="error('location')"
        >
          <input
            id="resource-location"
            type="text"
            class="field-input"
            formControlName="location"
            placeholder="e.g. Library · Shelf B2"
            autocomplete="off"
          />
        </app-field>

        <app-field
          label="Resource URL"
          forId="resource-url"
          hint="Optional link to a digital resource or catalogue entry."
          [error]="error('url')"
        >
          <input
            id="resource-url"
            type="url"
            class="field-input"
            formControlName="url"
            placeholder="https://…"
            autocomplete="off"
          />
        </app-field>

        <app-field
          label="Description"
          forId="resource-description"
          [error]="error('description')"
        >
          <textarea
            id="resource-description"
            class="field-textarea"
            formControlName="description"
            rows="3"
            placeholder="What is this resource used for?"
          ></textarea>
        </app-field>

        <app-toggle formControlName="is_available">
          Resource is available for campus use
        </app-toggle>
      </form>

      <div footer class="flex w-full items-center justify-end gap-2">
        <app-button variant="outline" (click)="closed.emit()">Cancel</app-button>
        <app-button [loading]="saving()" (click)="submit()">
          {{ resource() ? 'Save changes' : 'Create resource' }}
        </app-button>
      </div>
    </app-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceFormDialogComponent {
  readonly open = input(false);
  readonly resource = input<EducationalResource | null>(null);
  readonly saved = output<EducationalResource>();
  readonly closed = output<void>();

  private readonly resources = inject(ResourcesService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly lookup = inject(LookupService);
  protected readonly categoryOptions = RESOURCE_CATEGORY_OPTIONS;

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    category: ['OTHER' as ResourceCategory, [Validators.required]],
    description: [''],
    location: ['', [Validators.maxLength(200)]],
    url: ['', [Validators.pattern(/^https?:\/\/\S+$/i)]],
    room: this.fb.control<number | null>(null),
    is_available: [true],
  });

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const resource = this.resource();
      untracked(() => this.lookup.loadRooms());
      this.form.reset({
        title: resource?.title ?? '',
        category: resource?.category ?? 'OTHER',
        description: resource?.description ?? '',
        location: resource?.location ?? '',
        url: resource?.url ?? '',
        room: resource?.room ?? null,
        is_available: resource?.is_available ?? true,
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
    const payload: EducationalResourcePayload = {
      title: raw.title.trim(),
      category: raw.category,
      description: raw.description.trim(),
      location: raw.location.trim(),
      url: raw.url.trim(),
      room: raw.room,
      is_available: raw.is_available,
    };

    const existing = this.resource();
    const request = existing
      ? this.resources.update(existing.id, payload)
      : this.resources.create(payload);

    this.saving.set(true);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (resource) => {
        this.toast.success(
          existing ? 'Resource updated' : 'Resource created',
          resource.title,
        );
        this.saved.emit(resource);
      },
      error: (error: unknown) => {
        const apiError = ApiError.from(error);
        applyServerErrors(this.form, apiError);
        this.formError.set(apiError.nonFieldMessage ?? apiError.message);
      },
    });
  }
}
