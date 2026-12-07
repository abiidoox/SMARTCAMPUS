import { ChangeDetectionStrategy, Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import { Student, StudentPayload } from '../../core/models/campus.model';
import { StudentsService } from '../../core/services/students.service';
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
  selector: 'app-student-form-dialog',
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
      [title]="student() ? 'Modifier l’étudiant' : 'Ajouter l’étudiant'"
      [description]="
        student()
          ? 'Modifiez la fiche et l’état du compte de l’étudiant.'
          : 'Inscrivez un étudiant dans l’annuaire du campus.'
      "
      (closed)="closed.emit()"
    >
      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
        @if (formError()) {
          <app-inline-alert tone="danger">{{ formError() }}</app-inline-alert>
        }

        <app-field
          label="Matricule"
          forId="student-number"
          [required]="true"
          [error]="error('student_number')"
        >
          <input
            id="student-number"
            type="text"
            class="field-input"
            formControlName="student_number"
            placeholder="p. ex. S-2026-001"
            autocomplete="off"
            spellcheck="false"
          />
        </app-field>

        <div class="grid gap-4 sm:grid-cols-2">
          <app-field
            label="Prénom"
            forId="student-first-name"
            [required]="true"
            [error]="error('first_name')"
          >
            <input
              id="student-first-name"
              type="text"
              class="field-input"
              formControlName="first_name"
              autocomplete="off"
            />
          </app-field>

          <app-field
            label="Nom"
            forId="student-last-name"
            [required]="true"
            [error]="error('last_name')"
          >
            <input
              id="student-last-name"
              type="text"
              class="field-input"
              formControlName="last_name"
              autocomplete="off"
            />
          </app-field>
        </div>

        <app-field
          label="Courriel"
          forId="student-email"
          hint="Adresse électronique du campus facultative."
          [error]="error('email')"
        >
          <input
            id="student-email"
            type="email"
            class="field-input"
            formControlName="email"
            placeholder="student@campus.edu"
            autocomplete="off"
          />
        </app-field>

        <app-toggle formControlName="is_active">
          La fiche de l’étudiant est active
        </app-toggle>
      </form>

      <div footer class="flex w-full items-center justify-end gap-2">
        <app-button variant="outline" (click)="closed.emit()">Annuler</app-button>
        <app-button [loading]="saving()" (click)="submit()">
          {{ student() ? 'Enregistrer les modifications' : 'Créer l’étudiant' }}
        </app-button>
      </div>
    </app-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentFormDialogComponent {
  readonly open = input(false);
  readonly student = input<Student | null>(null);
  readonly saved = output<Student>();
  readonly closed = output<void>();

  private readonly students = inject(StudentsService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    student_number: ['', [Validators.required, Validators.maxLength(30)]],
    first_name: ['', [Validators.required, Validators.maxLength(100)]],
    last_name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.email, Validators.maxLength(254)]],
    is_active: [true],
  });

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const student = this.student();
      this.form.reset({
        student_number: student?.student_number ?? '',
        first_name: student?.first_name ?? '',
        last_name: student?.last_name ?? '',
        email: student?.email ?? '',
        is_active: student?.is_active ?? true,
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
    const payload: StudentPayload = {
      student_number: raw.student_number.trim(),
      first_name: raw.first_name.trim(),
      last_name: raw.last_name.trim(),
      email: raw.email.trim(),
      is_active: raw.is_active,
    };

    const existing = this.student();
    const request = existing
      ? this.students.update(existing.id, payload)
      : this.students.create(payload);

    this.saving.set(true);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (student) => {
        this.toast.success(
          existing ? 'Étudiant modifié' : 'Étudiant créé',
          `${student.full_name} · ${student.student_number}`,
        );
        this.saved.emit(student);
      },
      error: (error: unknown) => {
        const apiError = ApiError.from(error);
        applyServerErrors(this.form, apiError);
        this.formError.set(apiError.nonFieldMessage ?? apiError.message);
      },
    });
  }
}
