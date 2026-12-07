import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import { Room } from '../../core/models/campus.model';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { RoomsService } from '../../core/services/rooms.service';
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
import { RoomFormDialogComponent } from './room-form-dialog';

@Component({
  selector: 'app-rooms-page',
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
    RoomFormDialogComponent,
  ],
  template: `
    <app-page-header
      title="Salles"
      description="Salles du campus, capacités et capteurs associés."
    >
      @if (auth.isStaff()) {
        <app-button (click)="openCreate()">
          <app-icon icon name="plus" [size]="16" />
          Ajouter la salle
        </app-button>
      }
    </app-page-header>

    <section class="card" aria-label="Salles">
      <div class="card-header">
        <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <app-search-input
            class="w-full sm:w-64"
            [value]="list.search()"
            (valueChange)="list.setSearch($event)"
            placeholder="Rechercher les salles…"
            label="Rechercher les salles"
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
          {{ list.total() }} {{ list.total() === 1 ? 'room' : 'rooms' }}
        </p>
      </div>

      @if (list.error()) {
        <app-error-state [error]="list.error()" (retry)="list.load()" />
      } @else if (list.loading() && list.items().length === 0) {
        <div class="space-y-3 p-5">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="flex items-center gap-4">
              <app-skeleton width="12rem" height="0.9rem" />
              <app-skeleton width="8rem" height="0.9rem" />
              <app-skeleton width="5rem" height="0.9rem" />
              <app-skeleton width="4rem" height="0.9rem" class="ml-auto" />
            </div>
          }
        </div>
      } @else if (list.isEmpty()) {
        <app-empty-state
          icon="door-open"
          title="Aucune salle"
          [description]="
            list.search() || statusValue()
              ? 'Modifiez la recherche ou le filtre d’état.'
              : 'Ajoutez une salle pour y associer des capteurs et des ressources.'
          "
        >
          @if (auth.isStaff()) {
            <app-button size="sm" (click)="openCreate()">
              <app-icon icon name="plus" [size]="15" />
              Ajouter la salle
            </app-button>
          }
        </app-empty-state>
      } @else {
        <div class="table-scroll" tabindex="0" [class.opacity-60]="list.loading()">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="ariaSort('code')">
                  <app-sort-header
                    label="Salle"
                    field="code"
                    [active]="list.sort() === 'code'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('building')">
                  <app-sort-header
                    label="Bâtiment"
                    field="building"
                    [active]="list.sort() === 'building'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('floor')">
                  <app-sort-header
                    label="Étage"
                    field="floor"
                    [active]="list.sort() === 'floor'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('capacity')">
                  <app-sort-header
                    label="Capacité"
                    field="capacity"
                    [active]="list.sort() === 'capacity'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Capteurs</th>
                <th scope="col">Ressources</th>
                <th scope="col">État</th>
                @if (auth.isStaff()) {
                  <th scope="col" class="text-right">Actions</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (room of list.items(); track room.id) {
                <tr>
                  <td>
                    <span class="block font-medium text-ink">{{ room.code }}</span>
                    <span class="block text-xs text-muted">{{ room.name }}</span>
                  </td>
                  <td>{{ room.building }}</td>
                  <td class="tabular-nums">{{ room.floor }}</td>
                  <td class="tabular-nums">{{ room.capacity }}</td>
                  <td class="tabular-nums">{{ room.sensor_count }}</td>
                  <td class="tabular-nums">{{ room.resource_count }}</td>
                  <td>
                    <app-badge [tone]="room.is_active ? 'success' : 'neutral'" [dot]="true">
                      {{ room.is_active ? 'Actif' : 'Inactif' }}
                    </app-badge>
                  </td>
                  @if (auth.isStaff()) {
                    <td>
                      <div class="flex items-center justify-end gap-1">
                        <app-button
                          variant="ghost"
                          size="sm"
                          [iconOnly]="true"
                          ariaLabel="Modifier la salle"
                          title="Modifier la salle"
                          (click)="openEdit(room)"
                        >
                          <app-icon name="pencil" [size]="15" />
                        </app-button>
                        <app-button
                          variant="danger-ghost"
                          size="sm"
                          [iconOnly]="true"
                          ariaLabel="Supprimer la salle"
                          title="Supprimer la salle"
                          [loading]="deletingId() === room.id"
                          (click)="remove(room)"
                        >
                          <app-icon name="trash" [size]="15" />
                        </app-button>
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

    <app-room-form-dialog
      [open]="dialogOpen()"
      [room]="editing()"
      (saved)="onSaved()"
      (closed)="dialogOpen.set(false)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomsPageComponent implements OnInit {
  private readonly rooms = inject(RoomsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly list = new ListState<Room>((params) => this.rooms.list(params));

  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<Room | null>(null);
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

  protected openEdit(room: Room): void {
    this.editing.set(room);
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

  protected async remove(room: Room): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Supprimer la salle ?',
      message: `“${room.code} · ${room.name}” will be permanently removed.`,
      details:
        room.sensor_count > 0
          ? 'Réaffectez les capteurs liés à cette salle avant de la supprimer.'
          : undefined,
      confirmLabel: 'Supprimer la salle',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    this.deletingId.set(room.id);
    this.rooms
      .delete(room.id)
      .pipe(finalize(() => this.deletingId.set(null)))
      .subscribe({
        next: () => {
          this.toast.success('Salle supprimée', `${room.code} · ${room.name}`);
          void this.list.load();
        },
        error: (error: unknown) => {
          const apiError = ApiError.from(error);
          this.toast.error('Impossible de supprimer la salle', apiError.message);
        },
      });
  }
}
