import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { NAV_GROUPS } from '../../core/constants/navigation';
import { AuthService } from '../../core/services/auth.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { IconComponent } from '../../shared/ui/icon/icon';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, IconComponent],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-40 bg-ink/40 backdrop-blur-[2px] lg:hidden"
        aria-hidden="true"
        (click)="closed.emit()"
      ></div>
    }

    <aside
      class="fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-surface transition-transform duration-200 ease-out lg:translate-x-0"
      [class.-translate-x-full]="!open()"
    >
      <a
        routerLink="/"
        class="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-4"
        (click)="closed.emit()"
      >
        <span
          class="flex size-8 items-center justify-center rounded-lg bg-ink text-sm font-semibold text-white"
          aria-hidden="true"
          >S</span
        >
        <span class="min-w-0">
          <span class="block truncate text-sm font-semibold tracking-tight text-ink"
            >Smart Campus</span
          >
          <span class="block text-[11px] text-muted">Campus operations</span>
        </span>
      </a>

      <nav class="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        @for (group of groups(); track group.label) {
          <div class="mb-5 last:mb-0">
            <p
              class="mb-1.5 px-2.5 text-[10px] font-semibold tracking-widest text-faint uppercase"
            >
              {{ group.label }}
            </p>
            <ul class="space-y-0.5">
              @for (item of group.items; track item.route) {
                <li>
                  <a
                    [routerLink]="item.route"
                    routerLinkActive="bg-brand-50 text-brand-700"
                    [routerLinkActiveOptions]="{ exact: item.route === '/' }"
                    class="group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-ink-soft transition-colors hover:bg-line/40 hover:text-ink"
                    (click)="closed.emit()"
                  >
                    <app-icon
                      [name]="item.icon"
                      [size]="17"
                      class="opacity-70"
                    />
                    <span class="flex-1 truncate">{{ item.label }}</span>
                    @if (item.badge === 'alerts' && notifications.activeCount() > 0) {
                      <span
                        class="inline-flex min-w-5 items-center justify-center rounded-full bg-danger-50 px-1.5 py-0.5 text-[10px] font-semibold text-danger-700 ring-1 ring-danger-100 ring-inset"
                      >
                        {{ notifications.activeCount() > 99 ? '99+' : notifications.activeCount() }}
                      </span>
                    }
                  </a>
                </li>
              }
            </ul>
          </div>
        }
      </nav>

      <div class="shrink-0 border-t border-line p-3">
        <a
          href="/api/docs/"
          target="_blank"
          rel="noopener noreferrer"
          class="menu-item text-xs"
        >
          <app-icon name="book-open" [size]="15" class="text-faint" />
          <span class="flex-1">API reference</span>
          <app-icon name="external-link" [size]="12" class="text-faint" />
        </a>
        @if (auth.isStaff()) {
          <a
            href="/admin/"
            target="_blank"
            rel="noopener noreferrer"
            class="menu-item text-xs"
          >
            <app-icon name="shield" [size]="15" class="text-faint" />
            <span class="flex-1">Django admin</span>
            <app-icon name="external-link" [size]="12" class="text-faint" />
          </a>
        }
        <p class="mt-2 flex items-center gap-2 px-2.5 text-[11px] text-faint">
          <span class="size-1.5 rounded-full bg-success-500" aria-hidden="true"></span>
          Session active
        </p>
      </div>
    </aside>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  readonly open = input(false);
  readonly closed = output<void>();

  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationsService);

  protected readonly groups = computed(() =>
    NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!item.roles?.length) {
          return true;
        }
        return item.roles.includes('superuser') ? this.auth.isSuperuser() : this.auth.isStaff();
      }),
    })).filter((group) => group.items.length > 0),
  );
}
