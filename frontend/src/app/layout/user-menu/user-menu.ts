import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/ui/avatar/avatar';
import { BadgeComponent } from '../../shared/ui/badge/badge';
import { IconComponent } from '../../shared/ui/icon/icon';
import { PopoverComponent } from '../../shared/ui/popover/popover';

@Component({
  selector: 'app-user-menu',
  imports: [RouterLink, AvatarComponent, BadgeComponent, IconComponent, PopoverComponent],
  template: `
    @if (auth.user(); as user) {
      <app-popover align="end">
        <button
          trigger
          type="button"
          class="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-line/40"
        >
          <app-avatar
            [initials]="user.initials"
            [name]="user.display_name"
            size="sm"
            aria-hidden="true"
          />
          <span class="hidden min-w-0 text-left sm:block" aria-hidden="true">
            <span class="block max-w-32 truncate text-xs font-medium text-ink">{{
              user.display_name
            }}</span>
            <span class="block text-[11px] text-muted">{{ auth.roleLabel() }}</span>
          </span>
          <app-icon
            name="chevron-down"
            [size]="14"
            class="hidden text-faint sm:block"
            aria-hidden="true"
          />
          <span class="sr-only">Account menu for {{ user.display_name }}</span>
        </button>

        <div class="w-64">
          <div class="border-b border-line px-4 py-3">
            <p class="truncate text-sm font-semibold text-ink">{{ user.display_name }}</p>
            <p class="mt-0.5 truncate text-xs text-muted">{{ user.email || user.username }}</p>
            <div class="mt-2">
              <app-badge [tone]="user.is_superuser ? 'brand' : user.is_staff ? 'info' : 'neutral'">
                {{ auth.roleLabel() }}
              </app-badge>
            </div>
          </div>

          <div class="p-1.5">
            <a routerLink="/settings" class="menu-item">
              <app-icon name="settings" [size]="15" class="text-faint" />
              Settings
            </a>
            <a
              href="/api/docs/"
              target="_blank"
              rel="noopener noreferrer"
              class="menu-item"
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
                class="menu-item"
              >
                <app-icon name="shield" [size]="15" class="text-faint" />
                <span class="flex-1">Django admin</span>
                <app-icon name="external-link" [size]="12" class="text-faint" />
              </a>
            }
          </div>

          <div class="border-t border-line p-1.5">
            <button
              type="button"
              class="menu-item text-danger-600 hover:bg-danger-50 hover:text-danger-700"
              [disabled]="signingOut()"
              (click)="signOut()"
            >
              <app-icon name="log-out" [size]="15" />
              {{ signingOut() ? 'Signing out…' : 'Sign out' }}
            </button>
          </div>
        </div>
      </app-popover>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserMenuComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly signingOut = signal(false);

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
          this.toast.warning('Signed out locally', 'The server session could not be closed.');
          void this.router.navigate(['/login']);
        },
      });
  }
}
