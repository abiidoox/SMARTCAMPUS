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

        <a routerLink="/" class="relative self-start"><img src="/smart-campus.svg" alt="Smart Campus" width="188" height="40" /></a>

        <div class="relative w-full max-w-xl self-center text-center">
          <p class="text-xs font-medium tracking-widest text-white/40 uppercase">
            Espace de supervision
          </p>
          <h1 class="mt-3 text-4xl leading-tight font-semibold tracking-tight">
            Pilotez votre campus en un coup d’œil.
          </h1>
          <p class="mt-4 text-sm leading-6 text-white/60">
            Surveillez les salles, les capteurs et les alertes depuis un espace
            centralisé qui exploite les données de votre campus.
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
                <span class="block text-sm font-medium">Télémétrie en direct</span>
                <span class="block text-xs text-white/50"
                  >Suivez les conditions des salles et l’état des capteurs.</span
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
                <span class="block text-sm font-medium">Suivi des alertes</span>
                <span class="block text-xs text-white/50"
                  >Acquittez les alertes et consultez leur historique.</span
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
                <span class="block text-sm font-medium">Ressources du campus</span>
                <span class="block text-xs text-white/50"
                  >Retrouvez les salles, les équipements et les ressources pédagogiques.</span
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
              ><img src="/favicon.svg" alt="" width="32" height="32" /></span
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
          Session protégée par Django · Protection CSRF active
        </footer>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayoutComponent {
  protected readonly year = new Date().getFullYear();
}
