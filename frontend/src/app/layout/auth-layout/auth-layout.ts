import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { IconComponent } from '../../shared/ui/icon/icon';
import { CampusIllustrationComponent } from './campus-illustration';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, IconComponent, CampusIllustrationComponent],
  template: `
    <div class="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section
        class="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-info-700 via-brand-600 to-brand-800 p-10 text-white lg:flex xl:p-14"
      >
        <div class="auth-grid absolute inset-0" aria-hidden="true"></div>
        <div
          class="pointer-events-none absolute -top-32 -left-24 size-[420px] rounded-full bg-white/15 blur-3xl"
          aria-hidden="true"
        ></div>

        <a routerLink="/" class="relative flex items-center gap-2.5">
          <span
            class="flex size-8 items-center justify-center rounded-lg bg-white text-sm font-semibold text-ink"
            aria-hidden="true"
            >S</span
          >
          <span>
            <span class="block text-sm font-semibold tracking-tight">Smart Campus</span>
            <span class="block text-[11px] text-white/50">Campus operations</span>
          </span>
        </a>

        <div class="relative w-full max-w-xl self-center text-center">
          <p class="text-xs font-medium tracking-widest text-white/40 uppercase">
            Operations workspace
          </p>
          <h1 class="mt-3 text-4xl leading-tight font-semibold tracking-tight">
            Campus operations, clearly in view.
          </h1>
          <p class="mt-4 text-sm leading-6 text-white/60">
            Monitor rooms, sensors and alert conditions from a single operational
            workspace built on your existing campus data.
          </p>

          <div class="my-6 flex w-full justify-center text-white/95 xl:my-7">
            <app-campus-illustration />
          </div>

          <ul class="mx-auto max-w-md space-y-3.5 text-left">
            <li class="flex items-start gap-3">
              <span
                class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-white/10 text-white/80"
              >
                <app-icon name="activity" [size]="15" />
              </span>
              <span>
                <span class="block text-sm font-medium">Live telemetry</span>
                <span class="block text-xs text-white/50"
                  >Room conditions and device health as readings arrive.</span
                >
              </span>
            </li>
            <li class="flex items-start gap-3">
              <span
                class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-white/10 text-white/80"
              >
                <app-icon name="bell" [size]="15" />
              </span>
              <span>
                <span class="block text-sm font-medium">Alert triage</span>
                <span class="block text-xs text-white/50"
                  >Acknowledge abnormal conditions with a traceable history.</span
                >
              </span>
            </li>
            <li class="flex items-start gap-3">
              <span
                class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-white/10 text-white/80"
              >
                <app-icon name="book-open" [size]="15" />
              </span>
              <span>
                <span class="block text-sm font-medium">Campus resources</span>
                <span class="block text-xs text-white/50"
                  >Rooms, equipment and learning resources in one directory.</span
                >
              </span>
            </li>
          </ul>
        </div>

        <p class="relative text-center text-[11px] text-white/35">
          Authorised campus staff only · © {{ year }} Smart Campus
        </p>
      </section>

      <section class="flex min-h-dvh flex-col bg-canvas">
        <header
          class="flex h-16 items-center justify-between border-b border-line px-5 lg:hidden"
        >
          <a routerLink="/" class="flex items-center gap-2">
            <span
              class="flex size-8 items-center justify-center rounded-lg bg-ink text-sm font-semibold text-white"
              aria-hidden="true"
              >S</span
            >
            <span class="text-sm font-semibold tracking-tight text-ink">Smart Campus</span>
          </a>
        </header>

        <main class="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div class="w-full max-w-sm">
            <router-outlet />
          </div>
        </main>

        <footer class="px-5 pb-6 text-center text-[11px] text-faint">
          Session protected by Django · CSRF enabled
        </footer>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayoutComponent {
  protected readonly year = new Date().getFullYear();
}
