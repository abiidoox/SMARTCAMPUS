import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import { Student } from '../../core/models/campus.model';
import { ConfirmService } from '../../core/services/confirm.service';
import { StudentsService } from '../../core/services/students.service';
import { ToastService } from '../../core/services/toast.service';
import { ListState } from '../../core/utils/list-state';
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
import { StudentFormDialogComponent } from './student-form-dialog';

@Component({
  selector: 'app-students-page',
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
    StudentFormDialogComponent,
  ],
  template: `
    <app-page-header
      title="Étudiants"
      description="Annuaire des étudiants réservé aux administrateurs."
    >
      <app-button (click)="openCreate()">
        <app-icon icon name="plus" [size]="16" />
        Ajouter l’étudiant
      </app-button>
    </app-page-header>

    <section class="card" aria-label="Étudiants">
      <div class="card-header">
        <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <app-search-input
            class="w-full sm:w-64"
            [value]="list.search()"
            (valueChange)="list.setSearch($event)"
            placeholder="Rechercher les étudiants…"
            label="Rechercher les étudiants"
          />
          <select
            class="field-select w-full sm:w-40"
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
          {{ list.total() }} {{ list.total() === 1 ? 'student' : 'students' }}
        </p>
      </div>

      @if (list.error()) {
        <app-error-state [error]="list.error()" (retry)="list.load()" />
      } @else if (list.loading() && list.items().length === 0) {
        <div class="space-y-3 p-5">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="flex items-center gap-4">
              <app-skeleton width="7rem" height="0.9rem" />
              <app-skeleton width="11rem" height="0.9rem" />
              <app-skeleton width="12rem" height="0.9rem" />
              <app-skeleton width="4rem" height="0.9rem" class="ml-auto" />
            </div>
          }
        </div>
      } @else if (list.isEmpty()) {
        <app-empty-state
          icon="graduation-cap"
          title="Aucun étudiant"
          [description]="
            list.search() || statusValue()
              ? 'Modifiez la recherche ou le filtre d’état.'
              : 'Ajoutez un étudiant à l’annuaire du campus.'
          "
        >
          <app-button size="sm" (click)="openCreate()">
            <app-icon icon name="plus" [size]="15" />
            Ajouter l’étudiant
          </app-button>
        </app-empty-state>
      } @else {
        <div class="table-scroll" tabindex="0" [class.opacity-60]="list.loading()">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="ariaSort('student_number')">
                  <app-sort-header
                    label="Matricule"
                    field="student_number"
                    [active]="list.sort() === 'student_number'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('last_name')">
                  <app-sort-header
                    label="Nom"
                    field="last_name"
                    [active]="list.sort() === 'last_name'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Courriel</th>
                <th scope="col">État</th>
                <th scope="col" class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (student of list.items(); track student.id) {
                <tr>
                  <td class="font-mono text-xs font-medium text-ink">
                    {{ student.student_number }}
                  </td>
                  <td>
                    <span class="block font-medium text-ink">{{ student.full_name }}</span>
                  </td>
                  <td>
                    @if (student.email) {
                      <a
                        [href]="'mailto:' + student.email"
                        class="text-brand-600 transition-colors hover:text-brand-700"
                        >{{ student.email }}</a
                      >
                    } @else {
                      <span class="text-faint">—</span>
                    }
                  </td>
                  <td>
                    <app-badge [tone]="student.is_active ? 'success' : 'neutral'" [dot]="true">
                      {{ student.is_active ? 'Actif' : 'Inactif' }}
                    </app-badge>
                  </td>
                  <td>
                    <div class="flex items-center justify-end gap-1">
                      <app-button
                        variant="ghost"
                        size="sm"
                        [iconOnly]="true"
                        ariaLabel="Modifier l’étudiant"
                        title="Modifier l’étudiant"
                        (click)="openEdit(student)"
                      >
                        <app-icon name="pencil" [size]="15" />
                      </app-button>
                      <app-button
                        variant="danger-ghost"
                        size="sm"
                        [iconOnly]="true"
                        ariaLabel="Supprimer l’étudiant"
                        title="Supprimer l’étudiant"
                        [loading]="deletingId() === student.id"
                        (click)="remove(student)"
                      >
                        <app-icon name="trash" [size]="15" />
                      </app-button>
                    </div>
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

    <app-student-form-dialog
      [open]="dialogOpen()"
      [student]="editing()"
      (saved)="onSaved()"
      (closed)="dialogOpen.set(false)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentsPageComponent implements OnInit {
  private readonly students = inject(StudentsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly list = new ListState<Student>((params) => this.students.list(params));

  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<Student | null>(null);
  protected readonly deletingId = signal<number | null>(null);

  protected readonly statusValue = computed(() => {
    const value = this.list.filters()['is_active'];
    return value === true ? 'true' : value === false ? 'false' : '';
  });

  ngOnInit(): void {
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
    this.list.setFilter('is_active', value === '' ? null : value === 'true');
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  protected openEdit(student: Student): void {
    this.editing.set(student);
    this.dialogOpen.set(true);
  }

  protected onSaved(): void {
    const wasEditing = this.editing() !== null;
    this.dialogOpen.set(false);
    if (wasEditing) {
      void this.list.load();
    } else {
      this.list.resetFilters();
    }
  }

  protected async remove(student: Student): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Supprimer l’étudiant ?',
      message: `“${student.full_name}” (${student.student_number}) will be permanently removed.`,
      confirmLabel: 'Supprimer l’étudiant',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    this.deletingId.set(student.id);
    this.students
      .delete(student.id)
      .pipe(finalize(() => this.deletingId.set(null)))
      .subscribe({
        next: () => {
          this.toast.success('Étudiant supprimé', student.full_name);
          void this.list.load();
        },
        error: (error: unknown) => {
          const apiError = ApiError.from(error);
          this.toast.error('Impossible de supprimer l’étudiant', apiError.message);
        },
      });
  }
}
