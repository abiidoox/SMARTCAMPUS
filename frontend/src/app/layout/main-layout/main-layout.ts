import { ChangeDetectionStrategy, Component, OnDestroy, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NotificationsService } from '../../core/services/notifications.service';
import { SidebarComponent } from '../sidebar/sidebar';
import { TopbarComponent } from '../topbar/topbar';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <div class="min-h-dvh">
      <a href="#main" class="skip-link">Aller au contenu</a>
      <app-sidebar [open]="sidebarOpen()" (closed)="sidebarOpen.set(false)" />

      <div class="flex min-h-dvh flex-col lg:pl-[264px]">
        <app-topbar (menuClicked)="sidebarOpen.set(true)" />

        <main id="main" tabindex="-1" class="page-container flex-1 py-6 lg:py-8">
          <router-outlet />
        </main>

        <footer class="page-container pb-6">
          <p class="border-t border-line pt-4 text-[11px] text-faint">
            Smart Campus operations · Session protected by Django
          </p>
        </footer>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayoutComponent implements OnDestroy {
  protected readonly sidebarOpen = signal(false);

  private readonly notifications = inject(NotificationsService);

  constructor() {
    this.notifications.startPolling();
  }

  ngOnDestroy(): void {
    this.notifications.stopPolling();
  }
}
