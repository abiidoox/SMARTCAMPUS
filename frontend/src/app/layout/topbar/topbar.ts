import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

import { NAV_GROUPS } from '../../core/constants/navigation';
import { IconComponent } from '../../shared/ui/icon/icon';
import { NotificationsMenuComponent } from '../notifications-menu/notifications-menu';
import { UserMenuComponent } from '../user-menu/user-menu';

@Component({
  selector: 'app-topbar',
  imports: [IconComponent, NotificationsMenuComponent, UserMenuComponent],
  template: `
    <header
      class="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md"
    >
      <div class="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div class="flex min-w-0 items-center gap-2">
          <button
            type="button"
            class="flex size-9 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-line/50 lg:hidden"
            aria-label="Open navigation"
            (click)="menuClicked.emit()"
          >
            <app-icon name="menu" [size]="19" />
          </button>

          <div class="hidden items-center gap-2 text-sm sm:flex">
            <span class="text-muted">Smart Campus</span>
            <app-icon name="chevron-right" [size]="13" class="text-faint" />
            <span class="font-medium text-ink">{{ section() }}</span>
          </div>
          <span class="text-sm font-semibold tracking-tight text-ink sm:hidden"
            >Smart Campus</span
          >
        </div>

        <div class="flex items-center gap-1">
          <a
            href="/api/docs/"
            target="_blank"
            rel="noopener noreferrer"
            class="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-line/40 hover:text-ink md:inline-flex"
          >
            API docs
            <app-icon name="external-link" [size]="13" />
          </a>
          <app-notifications-menu />
          <div class="mx-1 h-6 w-px bg-line" aria-hidden="true"></div>
          <app-user-menu />
        </div>
      </div>
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopbarComponent {
  readonly menuClicked = output<void>();

  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly section = computed(() => {
    const path = this.url().split('?')[0];
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (item.route === '/' ? path === '/' : path.startsWith(item.route)) {
          return item.label;
        }
      }
    }
    return 'Overview';
  });
}
