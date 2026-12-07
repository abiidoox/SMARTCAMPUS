import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { RESOURCE_CATEGORY_OPTIONS } from '../../core/constants/options';
import { ApiError } from '../../core/models/api-error';
import { EducationalResource } from '../../core/models/campus.model';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { LookupService } from '../../core/services/lookup.service';
import { ResourcesService } from '../../core/services/resources.service';
import { ToastService } from '../../core/services/toast.service';
import { ListState } from '../../core/utils/list-state';
import { categoryIcon, categoryTone } from '../../core/utils/tone.utils';
import { BadgeComponent } from '../../shared/ui/badge/badge';
import { ButtonComponent } from '../../shared/ui/button/button';
import { ButtonLinkComponent } from '../../shared/ui/button/button-link';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state';
import { IconComponent } from '../../shared/ui/icon/icon';
import { PageHeaderComponent } from '../../shared/ui/page-header/page-header';
import { PaginationComponent } from '../../shared/ui/pagination/pagination';
import { SearchInputComponent } from '../../shared/ui/search-input/search-input';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton';
import { ResourceFormDialogComponent } from './resource-form-dialog';

@Component({
  selector: 'app-resources-page',
  imports: [
    BadgeComponent,
    ButtonComponent,
    ButtonLinkComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    IconComponent,
    PageHeaderComponent,
    PaginationComponent,
    SearchInputComponent,
    SkeletonComponent,
    ResourceFormDialogComponent,
  ],
  template: `
    <app-page-header
      title="Ressources"
      description="Livres, équipements et ressources numériques disponibles sur le campus."
    >
      @if (auth.isStaff()) {
        <app-button (click)="openCreate()">
          <app-icon icon name="plus" [size]="16" />
          Ajouter la ressource
        </app-button>
      }
    </app-page-header>

    <section aria-label="Catalogue des ressources">
      <div class="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <app-search-input
          class="w-full sm:w-64"
          [value]="list.search()"
          (valueChange)="list.setSearch($event)"
          placeholder="Rechercher les ressources…"
          label="Rechercher les ressources"
        />
        <select
          class="field-select w-full sm:w-44"
          [value]="categoryValue()"
          (change)="onCategoryChange($event)"
          aria-label="Filtrer par catégorie"
        >
          <option value="">Toutes les catégories</option>
          @for (option of categoryOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
        <select
          class="field-select w-full sm:w-40"
          [value]="availabilityValue()"
          (change)="onAvailabilityChange($event)"
          aria-label="Filtrer par disponibilité"
        >
          <option value="">Toutes les disponibilités</option>
          <option value="true">Disponible</option>
          <option value="false">Indisponible</option>
        </select>
        <select
          class="field-select w-full sm:ml-auto sm:w-44"
          [value]="sortValue()"
          (change)="onSortChange($event)"
          aria-label="Trier les ressources"
        >
          <option value="title:asc">Titre de A à Z</option>
          <option value="title:desc">Titre de Z à A</option>
          <option value="category:asc">Catégorie</option>
          <option value="is_available:desc">Disponibles en premier</option>
          <option value="room__code:asc">Salle</option>
        </select>
      </div>

      @if (list.error()) {
        <div class="card">
          <app-error-state [error]="list.error()" (retry)="list.load()" />
        </div>
      } @else if (list.loading() && list.items().length === 0) {
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          @for (item of [1, 2, 3, 4, 5, 6]; track item) {
            <div class="card p-5">
              <div class="flex items-center justify-between">
                <app-skeleton width="2.25rem" height="2.25rem" />
                <app-skeleton width="4rem" height="1rem" />
              </div>
              <app-skeleton width="75%" height="1rem" class="mt-4" />
              <app-skeleton width="100%" height="0.7rem" class="mt-3" />
              <app-skeleton width="85%" height="0.7rem" class="mt-2" />
              <app-skeleton width="45%" height="0.7rem" class="mt-5" />
            </div>
          }
        </div>
      } @else if (list.isEmpty()) {
        <div class="card">
          <app-empty-state
            icon="book-open"
            title="Aucune ressource"
            [description]="
              hasFilters()
                ? 'Modifiez la recherche ou les filtres de catégorie et de disponibilité.'
                : 'Ajoutez une première ressource au catalogue.'
            "
          >
            @if (hasFilters()) {
              <app-button variant="outline" size="sm" (click)="resetFilters()">
                Effacer les filtres
              </app-button>
            } @else if (auth.isStaff()) {
              <app-button size="sm" (click)="openCreate()">
                <app-icon icon name="plus" [size]="15" />
                Ajouter la ressource
              </app-button>
            }
          </app-empty-state>
        </div>
      } @else {
        <div
          class="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3"
          [class.opacity-60]="list.loading()"
        >
          @for (resource of list.items(); track resource.id) {
            <article class="card flex h-full flex-col p-5">
              <div class="flex items-start justify-between gap-3">
                <span [class]="iconClasses(resource)">
                  <app-icon [name]="icon(resource)" [size]="17" />
                </span>
                <app-badge [tone]="tone(resource)">
                  {{ resource.category_display }}
                </app-badge>
              </div>

              <h3 class="mt-3 text-sm font-semibold text-ink">{{ resource.title }}</h3>
              <p class="mt-1 line-clamp-3 text-sm leading-6 text-muted">
                {{ resource.description || 'Aucune description renseignée.' }}
              </p>

              <dl class="mt-4 space-y-1.5 text-xs">
                <div class="flex gap-2">
                  <dt class="w-16 shrink-0 text-faint">Emplacement</dt>
                  <dd class="min-w-0 truncate text-ink-soft">
                    {{ resource.location || '—' }}
                  </dd>
                </div>
                <div class="flex gap-2">
                  <dt class="w-16 shrink-0 text-faint">Salle</dt>
                  <dd class="min-w-0 truncate text-ink-soft">
                    {{
                      resource.room_detail
                        ? resource.room_detail.code + ' · ' + resource.room_detail.name
                        : 'Unassigned'
                    }}
                  </dd>
                </div>
              </dl>

              <div
                class="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4"
              >
                <app-badge [tone]="resource.is_available ? 'success' : 'neutral'" [dot]="true">
                  {{ resource.is_available ? 'Disponible' : 'Indisponible' }}
                </app-badge>

                <div class="flex items-center gap-1">
                  @if (resource.url) {
                    <app-button-link
                      [href]="resource.url"
                      [external]="true"
                      variant="ghost"
                      size="sm"
                      [iconOnly]="true"
                      ariaLabel="Ouvrir le lien de la ressource"
                      title="Ouvrir le lien de la ressource"
                    >
                      <app-icon name="external-link" [size]="15" />
                    </app-button-link>
                  }
                  @if (auth.isStaff()) {
                    <app-button
                      variant="ghost"
                      size="sm"
                      [iconOnly]="true"
                      ariaLabel="Modifier la ressource"
                      title="Modifier la ressource"
                      (click)="openEdit(resource)"
                    >
                      <app-icon name="pencil" [size]="15" />
                    </app-button>
                    <app-button
                      variant="danger-ghost"
                      size="sm"
                      [iconOnly]="true"
                      ariaLabel="Supprimer la ressource"
                      title="Supprimer la ressource"
                      [loading]="deletingId() === resource.id"
                      (click)="remove(resource)"
                    >
                      <app-icon name="trash" [size]="15" />
                    </app-button>
                  }
                </div>
              </div>
            </article>
          }
        </div>

        <div class="card mt-4">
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
        </div>
      }
    </section>

    <app-resource-form-dialog
      [open]="dialogOpen()"
      [resource]="editing()"
      (saved)="onSaved()"
      (closed)="dialogOpen.set(false)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourcesPageComponent implements OnInit {
  private readonly resources = inject(ResourcesService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly lookup = inject(LookupService);

  protected readonly list = new ListState<EducationalResource>((params) =>
    this.resources.list(params),
  );
  protected readonly categoryOptions = RESOURCE_CATEGORY_OPTIONS;

  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<EducationalResource | null>(null);
  protected readonly deletingId = signal<number | null>(null);

  protected readonly categoryValue = computed(() =>
    String(this.list.filters()['category'] ?? ''),
  );
  protected readonly availabilityValue = computed(() => {
    const value = this.list.filters()['is_available'];
    return value === true ? 'true' : value === false ? 'false' : '';
  });
  protected readonly sortValue = computed(() =>
    this.list.sort()
      ? `${this.list.sort()}:${this.list.direction()}`
      : 'title:asc',
  );

  protected readonly hasFilters = computed(
    () =>
      !!this.list.search() ||
      !!this.list.filters()['category'] ||
      this.list.filters()['is_available'] !== undefined,
  );

  ngOnInit(): void {
    this.lookup.loadRooms();
    void this.list.load();
  }

  protected onCategoryChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('category', value || null);
  }

  protected onAvailabilityChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('is_available', value === '' ? null : value === 'true');
  }

  protected onSortChange(event: Event): void {
    const [field, direction] = (event.target as HTMLSelectElement).value.split(':');
    this.list.setOrdering(field, direction === 'desc' ? 'desc' : 'asc');
  }

  protected resetFilters(): void {
    this.list.resetFilters();
  }

  protected icon(resource: EducationalResource) {
    return categoryIcon(resource.category);
  }

  protected tone(resource: EducationalResource) {
    return categoryTone(resource.category);
  }

  protected iconClasses(resource: EducationalResource): string {
    const base = 'flex size-9 shrink-0 items-center justify-center rounded-lg';
    switch (resource.category) {
      case 'BOOK':
        return `${base} bg-brand-50 text-brand-600`;
      case 'EQUIPMENT':
        return `${base} bg-warning-50 text-warning-600`;
      case 'DIGITAL':
        return `${base} bg-info-50 text-info-600`;
      default:
        return `${base} bg-line/60 text-ink-soft`;
    }
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  protected openEdit(resource: EducationalResource): void {
    this.editing.set(resource);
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

  protected async remove(resource: EducationalResource): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Supprimer la ressource ?',
      message: `“${resource.title}” will be permanently removed from the directory.`,
      confirmLabel: 'Supprimer la ressource',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    this.deletingId.set(resource.id);
    this.resources
      .delete(resource.id)
      .pipe(finalize(() => this.deletingId.set(null)))
      .subscribe({
        next: () => {
          this.toast.success('Ressource supprimée', resource.title);
          void this.list.load();
        },
        error: (error: unknown) => {
          const apiError = ApiError.from(error);
          this.toast.error('Impossible de supprimer la ressource', apiError.message);
        },
      });
  }
}
