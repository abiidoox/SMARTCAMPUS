import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import {
  ALERT_SEVERITY_OPTIONS,
  CONDITION_TYPE_OPTIONS,
  SENSOR_TYPE_OPTIONS,
} from '../../core/constants/options';
import { ApiError } from '../../core/models/api-error';
import { AlertRule } from '../../core/models/campus.model';
import { AlertRulesService } from '../../core/services/alert-rules.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { formatDate, formatDateTime } from '../../core/utils/format.utils';
import { ListState } from '../../core/utils/list-state';
import { severityTone } from '../../core/utils/tone.utils';
import { AvatarComponent } from '../../shared/ui/avatar/avatar';
import { BadgeComponent } from '../../shared/ui/badge/badge';
import { ButtonComponent } from '../../shared/ui/button/button';
import { ButtonLinkComponent } from '../../shared/ui/button/button-link';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state';
import { IconComponent } from '../../shared/ui/icon/icon';
import { InlineAlertComponent } from '../../shared/ui/inline-alert/inline-alert';
import { PageHeaderComponent } from '../../shared/ui/page-header/page-header';
import { PaginationComponent } from '../../shared/ui/pagination/pagination';
import { SearchInputComponent } from '../../shared/ui/search-input/search-input';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton';
import { SortHeaderComponent } from '../../shared/ui/sort-header/sort-header';
import { AlertRuleFormDialogComponent } from './alert-rule-form-dialog';

@Component({
  selector: 'app-settings-page',
  imports: [
    AvatarComponent,
    BadgeComponent,
    ButtonComponent,
    ButtonLinkComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    IconComponent,
    InlineAlertComponent,
    PageHeaderComponent,
    PaginationComponent,
    SearchInputComponent,
    SkeletonComponent,
    SortHeaderComponent,
    AlertRuleFormDialogComponent,
  ],
  template: `
    <app-page-header
      title="Settings"
      description="Manage alert rules, review your account and access platform tools."
    />

    <section class="card" aria-labelledby="alert-rules-title">
      <div class="card-header">
        <div>
          <h2 id="alert-rules-title" class="section-title">Alert rules</h2>
          <p class="mt-0.5 text-xs text-muted">
            Conditions evaluated against incoming sensor readings.
          </p>
        </div>
        @if (auth.isStaff()) {
          <app-button size="sm" (click)="openCreate()">
            <app-icon icon name="plus" [size]="15" />
            Add rule
          </app-button>
        }
      </div>

      @if (!auth.isStaff()) {
        <div class="px-4 pt-4 sm:px-5">
          <app-inline-alert tone="neutral">
            Alert rules are read-only for members. Staff access is required to make
            changes.
          </app-inline-alert>
        </div>
      }

      <div class="flex flex-col gap-2 border-b border-line px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:px-5">
        <app-search-input
          class="w-full sm:w-56"
          [value]="list.search()"
          (valueChange)="list.setSearch($event)"
          placeholder="Search rules…"
          label="Search alert rules"
        />
        <select
          class="field-select w-full sm:w-40"
          [value]="typeValue()"
          (change)="onTypeChange($event)"
          aria-label="Filter by sensor type"
        >
          <option value="">All types</option>
          @for (option of typeOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
        <select
          class="field-select w-full sm:w-40"
          [value]="severityValue()"
          (change)="onSeverityChange($event)"
          aria-label="Filter by severity"
        >
          <option value="">All severities</option>
          @for (option of severityOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
        <select
          class="field-select w-full sm:w-36"
          [value]="statusValue()"
          (change)="onStatusChange($event)"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      @if (list.error()) {
        <app-error-state [error]="list.error()" (retry)="list.load()" />
      } @else if (list.loading() && list.items().length === 0) {
        <div class="space-y-3 p-5">
          @for (row of [1, 2, 3, 4]; track row) {
            <div class="flex items-center gap-4">
              <app-skeleton width="13rem" height="0.9rem" />
              <app-skeleton width="7rem" height="0.9rem" />
              <app-skeleton width="9rem" height="0.9rem" />
              <app-skeleton width="5rem" height="0.9rem" class="ml-auto" />
            </div>
          }
        </div>
      } @else if (list.isEmpty()) {
        <app-empty-state
          icon="sliders"
          title="No alert rules found"
          [description]="
            hasFilters()
              ? 'Try adjusting the search or filters.'
              : 'Create a rule to start evaluating incoming sensor readings.'
          "
        >
          @if (auth.isStaff() && !hasFilters()) {
            <app-button size="sm" (click)="openCreate()">
              <app-icon icon name="plus" [size]="15" />
              Add rule
            </app-button>
          } @else if (hasFilters()) {
            <app-button variant="outline" size="sm" (click)="list.resetFilters()">
              Clear filters
            </app-button>
          }
        </app-empty-state>
      } @else {
        <div class="table-scroll" tabindex="0" [class.opacity-60]="list.loading()">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col" [attr.aria-sort]="ariaSort('name')">
                  <app-sort-header
                    label="Rule"
                    field="name"
                    [active]="list.sort() === 'name'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col" [attr.aria-sort]="ariaSort('sensor_type')">
                  <app-sort-header
                    label="Sensor type"
                    field="sensor_type"
                    [active]="list.sort() === 'sensor_type'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Condition</th>
                <th scope="col">Threshold</th>
                <th scope="col" [attr.aria-sort]="ariaSort('severity')">
                  <app-sort-header
                    label="Severity"
                    field="severity"
                    [active]="list.sort() === 'severity'"
                    [direction]="list.direction()"
                    (sortChange)="list.setSort($event)"
                  />
                </th>
                <th scope="col">Status</th>
                @if (auth.isStaff()) {
                  <th scope="col" class="text-right">Actions</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (rule of list.items(); track rule.id) {
                <tr>
                  <td class="font-medium text-ink">{{ rule.name }}</td>
                  <td>{{ rule.sensor_type_display }}</td>
                  <td>{{ condition(rule) }}</td>
                  <td class="text-muted">{{ threshold(rule) }}</td>
                  <td>
                    <app-badge [tone]="severity(rule)" [dot]="true">
                      {{ rule.severity_display }}
                    </app-badge>
                  </td>
                  <td>
                    <app-badge [tone]="rule.is_active ? 'success' : 'neutral'" [dot]="true">
                      {{ rule.is_active ? 'Active' : 'Inactive' }}
                    </app-badge>
                  </td>
                  @if (auth.isStaff()) {
                    <td>
                      <div class="flex items-center justify-end gap-1">
                        <app-button
                          variant="ghost"
                          size="sm"
                          [iconOnly]="true"
                          ariaLabel="Edit alert rule"
                          title="Edit alert rule"
                          (click)="openEdit(rule)"
                        >
                          <app-icon name="pencil" [size]="15" />
                        </app-button>
                        <app-button
                          variant="danger-ghost"
                          size="sm"
                          [iconOnly]="true"
                          ariaLabel="Delete alert rule"
                          title="Delete alert rule"
                          [loading]="deletingId() === rule.id"
                          (click)="remove(rule)"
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

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <section class="card" aria-labelledby="profile-title">
        <div class="card-header">
          <div>
            <h2 id="profile-title" class="section-title">Account</h2>
            <p class="mt-0.5 text-xs text-muted">Your authenticated campus identity.</p>
          </div>
          <app-badge [tone]="auth.isSuperuser() ? 'brand' : auth.isStaff() ? 'info' : 'neutral'">
            {{ auth.roleLabel() }}
          </app-badge>
        </div>
        <div class="card-body">
          @if (auth.user(); as user) {
            <div class="flex items-center gap-3">
              <app-avatar [initials]="user.initials" [name]="user.display_name" size="lg" />
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">{{ user.display_name }}</p>
                <p class="truncate text-xs text-muted">@{{ user.username }}</p>
                <p class="truncate text-xs text-muted">{{ user.email || 'No email on file' }}</p>
              </div>
            </div>

            <dl class="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-5 text-sm sm:grid-cols-2">
              <div>
                <dt class="text-xs text-muted">Role</dt>
                <dd class="mt-0.5 font-medium text-ink">{{ auth.roleLabel() }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">Account status</dt>
                <dd class="mt-0.5">
                  <app-badge [tone]="user.is_active ? 'success' : 'neutral'" [dot]="true">
                    {{ user.is_active ? 'Active' : 'Inactive' }}
                  </app-badge>
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted">Last sign-in</dt>
                <dd class="mt-0.5 text-ink-soft">{{ dateTime(user.last_login) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted">Member since</dt>
                <dd class="mt-0.5 text-ink-soft">{{ date(user.date_joined) }}</dd>
              </div>
            </dl>
          }
        </div>
      </section>

      <section class="card" aria-labelledby="security-title">
        <div class="card-header">
          <div>
            <h2 id="security-title" class="section-title">Session &amp; access</h2>
            <p class="mt-0.5 text-xs text-muted">
              Authentication and platform entry points.
            </p>
          </div>
        </div>
        <div class="card-body space-y-3">
          <div class="flex items-start gap-3 rounded-lg border border-line bg-surface-subtle px-4 py-3">
            <app-icon name="lock" [size]="16" class="mt-0.5 text-success-600" />
            <div>
              <p class="text-sm font-medium text-ink">Session authentication</p>
              <p class="mt-0.5 text-xs text-muted">
                Signed in with an HttpOnly Django session cookie.
              </p>
            </div>
          </div>
          <div class="flex items-start gap-3 rounded-lg border border-line bg-surface-subtle px-4 py-3">
            <app-icon name="shield" [size]="16" class="mt-0.5 text-brand-600" />
            <div>
              <p class="text-sm font-medium text-ink">CSRF protection</p>
              <p class="mt-0.5 text-xs text-muted">
                Every write request is verified against a rotating CSRF token.
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <app-button-link href="/api/docs/" [external]="true" variant="outline" size="sm">
              <app-icon icon name="book-open" [size]="15" />
              API reference
            </app-button-link>
            @if (auth.isStaff()) {
              <app-button-link href="/admin/" [external]="true" variant="outline" size="sm">
                <app-icon icon name="shield" [size]="15" />
                Django admin
              </app-button-link>
            }
            <app-button
              variant="danger-ghost"
              size="sm"
              class="sm:ml-auto"
              [loading]="signingOut()"
              (click)="signOut()"
            >
              <app-icon icon name="log-out" [size]="15" />
              Sign out
            </app-button>
          </div>
        </div>
      </section>
    </div>

    @if (auth.isStaff()) {
      <app-alert-rule-form-dialog
        [open]="dialogOpen()"
        [rule]="editing()"
        (saved)="onSaved()"
        (closed)="dialogOpen.set(false)"
      />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPageComponent implements OnInit {
  private readonly rules = inject(AlertRulesService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly list = new ListState<AlertRule>((params) => this.rules.list(params));
  protected readonly typeOptions = SENSOR_TYPE_OPTIONS;
  protected readonly severityOptions = ALERT_SEVERITY_OPTIONS;
  protected readonly conditionOptions = CONDITION_TYPE_OPTIONS;

  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<AlertRule | null>(null);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly signingOut = signal(false);

  protected readonly typeValue = computed(() =>
    String(this.list.filters()['sensor_type'] ?? ''),
  );
  protected readonly severityValue = computed(() =>
    String(this.list.filters()['severity'] ?? ''),
  );
  protected readonly statusValue = computed(() => {
    const value = this.list.filters()['is_active'];
    return value === true ? 'true' : value === false ? 'false' : '';
  });
  protected readonly hasFilters = computed(
    () =>
      !!this.list.search() ||
      !!this.list.filters()['sensor_type'] ||
      !!this.list.filters()['severity'] ||
      this.list.filters()['is_active'] !== undefined,
  );

  ngOnInit(): void {
    void this.list.load();
  }

  protected ariaSort(field: string): 'ascending' | 'descending' | 'none' {
    if (this.list.sort() !== field) {
      return 'none';
    }
    return this.list.direction() === 'asc' ? 'ascending' : 'descending';
  }

  protected onTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('sensor_type', value || null);
  }

  protected onSeverityChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('severity', value || null);
  }

  protected onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.list.setFilter('is_active', value === '' ? null : value === 'true');
  }

  protected condition(rule: AlertRule): string {
    return (
      this.conditionOptions.find((option) => option.value === rule.condition_type)
        ?.label ?? rule.condition_type_display
    );
  }

  protected threshold(rule: AlertRule): string {
    if (rule.condition_type === 'ROOM_CAPACITY') {
      return 'Room capacity';
    }
    const parts: string[] = [];
    if (rule.min_value !== null) {
      parts.push(`min ${rule.min_value}`);
    }
    if (rule.max_value !== null) {
      parts.push(`max ${rule.max_value}`);
    }
    return parts.length ? parts.join(' · ') : '—';
  }

  protected severity(rule: AlertRule) {
    return severityTone(rule.severity);
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  protected openEdit(rule: AlertRule): void {
    this.editing.set(rule);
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

  protected async remove(rule: AlertRule): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: 'Delete alert rule?',
      message: `“${rule.name}” will stop evaluating new readings.`,
      details:
        'Rules with existing alert history are protected and cannot be deleted. Deactivate the rule instead.',
      confirmLabel: 'Delete rule',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    this.deletingId.set(rule.id);
    this.rules
      .delete(rule.id)
      .pipe(finalize(() => this.deletingId.set(null)))
      .subscribe({
        next: () => {
          this.toast.success('Alert rule deleted', rule.name);
          void this.list.load();
        },
        error: (error: unknown) => {
          const apiError = ApiError.from(error);
          this.toast.error('Could not delete alert rule', apiError.message);
        },
      });
  }

  protected signOut(): void {
    if (this.signingOut()) {
      return;
    }
    this.signingOut.set(true);
    this.auth
      .logout()
      .pipe(finalize(() => this.signingOut.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigate(['/login']);
        },
        error: () => {
          this.auth.clearSession();
          void this.router.navigate(['/login']);
        },
      });
  }

  protected readonly dateTime = formatDateTime;
  protected readonly date = formatDate;
}
