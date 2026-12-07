import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { ApiError } from '../../core/models/api-error';
import { AuthService } from '../../core/services/auth.service';
import { safeReturnUrl } from '../../core/utils/navigation.utils';
import { markAllAsTouched, visibleFieldError } from '../../core/utils/form.utils';
import { ButtonComponent } from '../../shared/ui/button/button';
import { FieldComponent } from '../../shared/ui/field/field';
import { IconComponent } from '../../shared/ui/icon/icon';
import { InlineAlertComponent } from '../../shared/ui/inline-alert/inline-alert';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FieldComponent,
    IconComponent,
    InlineAlertComponent,
  ],
  template: `
    <div class="animate-slide-up">
      <div class="mb-8">
        <span
          class="mb-5 flex size-10 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600"
        >
          <app-icon name="lock" [size]="18" />
        </span>
        <h1 class="text-2xl font-semibold tracking-tight text-ink">Bienvenue</h1>
        <p class="mt-1 text-sm text-muted">
          Connectez-vous avec votre compte campus.
        </p>
      </div>

      @if (expired()) {
        <div class="mb-5">
          <app-inline-alert tone="warning" title="Votre session a expiré">
            Reconnectez-vous pour reprendre votre session.
          </app-inline-alert>
        </div>
      }

      @if (error()) {
        <div class="mb-5">
          <app-inline-alert tone="danger" title="Échec de la connexion">
            {{ error() }}
          </app-inline-alert>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4" novalidate>
        <app-field
          label="Identifiant"
          forId="login-username"
          [required]="true"
          [error]="usernameError()"
        >
          <input
            id="login-username"
            type="text"
            class="field-input"
            formControlName="username"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            autofocus
          />
        </app-field>

        <app-field
          label="Mot de passe"
          forId="login-password"
          [required]="true"
          [error]="passwordError()"
        >
          <div class="relative">
            <input
              id="login-password"
              [type]="showPassword() ? 'text' : 'password'"
              class="field-input pr-10"
              formControlName="password"
              autocomplete="current-password"
            />
            <button
              type="button"
              class="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded text-faint transition-colors hover:text-ink"
              [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
              (click)="showPassword.set(!showPassword())"
            >
              <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="16" />
            </button>
          </div>
        </app-field>

        <app-button
          type="submit"
          size="lg"
          [block]="true"
          [loading]="submitting()"
          class="pt-1"
        >
          Se connecter
        </app-button>
      </form>

      <p class="mt-6 text-center text-xs leading-5 text-muted">
        Besoin d’un accès ? Contactez votre administrateur.
      </p>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly expired = signal(
    this.route.snapshot.queryParamMap.get('expired') === '1',
  );

  private readonly returnUrl = safeReturnUrl(
    this.route.snapshot.queryParamMap.get('returnUrl'),
  );

  protected usernameError(): string | null {
    return visibleFieldError(this.form.controls.username);
  }

  protected passwordError(): string | null {
    return visibleFieldError(this.form.controls.password);
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }

    this.error.set(null);
    markAllAsTouched(this.form);
    if (this.form.invalid) {
      return;
    }

    this.submitting.set(true);
    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(this.returnUrl);
        },
        error: (error: unknown) => {
          const apiError = ApiError.from(error);
          this.error.set(apiError.message);
        },
      });
  }
}
