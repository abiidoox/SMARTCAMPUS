import { AbstractControl, FormGroup } from '@angular/forms';

import { ApiError } from '../models/api-error';

function firstError(control: AbstractControl): string | null {
  const errors = control.errors;
  if (!errors) {
    return null;
  }
  if (errors['server']) {
    return String(errors['server']);
  }
  if (errors['required']) {
    return 'Ce champ est obligatoire.';
  }
  if (errors['email']) {
    return 'Saisissez une adresse électronique valide.';
  }
  if (errors['url']) {
    return 'Saisissez une URL valide.';
  }
  if (errors['minlength']) {
    return `Use at least ${errors['minlength'].requiredLength} characters.`;
  }
  if (errors['maxlength']) {
    return `Use at most ${errors['maxlength'].requiredLength} characters.`;
  }
  if (errors['min']) {
    return `La valeur minimale est ${errors['min'].min}.`;
  }
  if (errors['max']) {
    return `La valeur maximale est ${errors['max'].max}.`;
  }
  if (errors['minDate']) {
    return 'Choisissez une date à partir de la date de début.';
  }
  if (errors['pattern']) {
    return 'Saisissez une valeur valide.';
  }
  return 'Saisissez une valeur valide.';
}

export function visibleFieldError(control: AbstractControl | null | undefined): string | null {
  if (!control) {
    return null;
  }
  if (control.errors?.['server']) {
    return firstError(control);
  }
  if (!control.invalid || !(control.touched || control.dirty)) {
    return null;
  }
  return firstError(control);
}

export function markAllAsTouched(control: AbstractControl): void {
  control.markAsTouched();
  if (control instanceof FormGroup) {
    for (const child of Object.values(control.controls)) {
      markAllAsTouched(child);
    }
  }
}

export function clearServerErrors(control: AbstractControl): void {
  if (control.errors?.['server']) {
    const { server: _server, ...rest } = control.errors;
    control.setErrors(Object.keys(rest).length ? rest : null);
  }
  if (control instanceof FormGroup) {
    for (const child of Object.values(control.controls)) {
      clearServerErrors(child);
    }
  }
}

export function applyServerErrors(form: FormGroup, error: ApiError): void {
  clearServerErrors(form);
  const fieldMessages = error.fieldMessages;
  let matched = false;

  for (const [field, message] of Object.entries(fieldMessages)) {
    const control = form.get(field);
    if (!control) {
      continue;
    }
    matched = true;
    control.setErrors({ ...(control.errors ?? {}), server: message });
    control.markAsTouched();
  }

  const nonField = error.nonFieldMessage ?? (matched ? null : error.message);
  if (nonField) {
    form.setErrors({ ...(form.errors ?? {}), server: nonField });
  }
}

export function formLevelError(form: FormGroup): string | null {
  return form.errors?.['server'] ? String(form.errors['server']) : null;
}

export function focusFirstInvalid(form: FormGroup, root: HTMLElement | null): void {
  if (!root) {
    return;
  }
  const invalid = root.querySelector<HTMLElement>('[aria-invalid="true"]');
  invalid?.focus();
}
