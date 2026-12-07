import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ButtonLinkComponent } from '../../shared/ui/button/button-link';
import { IconComponent } from '../../shared/ui/icon/icon';

@Component({
  selector: 'app-not-found-page',
  imports: [ButtonLinkComponent, IconComponent],
  template: `
    <div class="flex min-h-[60vh] items-center justify-center">
      <div class="max-w-md text-center">
        <span
          class="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl border border-line bg-surface text-muted shadow-card"
        >
          <app-icon name="search" [size]="22" />
        </span>
        <p class="text-xs font-semibold tracking-widest text-brand-600 uppercase">
          Error 404
        </p>
        <h1 class="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Page introuvable
        </h1>
        <p class="mt-2 text-sm leading-6 text-muted">
          Cette page est introuvable, a été déplacée ou vous ne disposez peut-être pas de
          access to it.
        </p>
        <div class="mt-6 flex items-center justify-center gap-2">
          <app-button-link routerLink="/" variant="outline">
            <app-icon icon name="arrow-left" [size]="15" />
            Retour à la vue d’ensemble
          </app-button-link>
          <app-button-link routerLink="/alerts">
            Voir les alertes
            <app-icon icon name="arrow-right" [size]="15" />
          </app-button-link>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPageComponent {}
