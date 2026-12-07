import { HttpErrorResponse } from '@angular/common/http';

import { ApiErrorEnvelope } from './api.model';

const DEFAULT_MESSAGES: Record<number, string> = {
  0: 'Serveur inaccessible. Vérifiez votre connexion et réessayez.',
  400: 'Corrigez les champs signalés.',
  401: 'Votre session a expiré. Reconnectez-vous.',
  403: 'Vous n’avez pas l’autorisation d’effectuer cette action.',
  404: 'La ressource demandée est introuvable.',
  405: 'Cette action n’est pas prise en charge.',
  409: 'La demande est incompatible avec l’état actuel de la ressource.',
  429: 'Trop de demandes. Patientez un instant et réessayez.',
  500: 'Le serveur a rencontré une erreur inattendue.',
  502: 'Le serveur est temporairement indisponible.',
  503: 'Le service est temporairement indisponible.',
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static from(error: unknown): ApiError {
    if (error instanceof ApiError) {
      return error;
    }

    if (error instanceof HttpErrorResponse) {
      const body = error.error as Partial<ApiErrorEnvelope> | string | null;
      const envelope =
        body && typeof body === 'object' && 'error' in body ? body.error : undefined;

      if (envelope) {
        return new ApiError(
          error.status,
          envelope.code,
          envelope.message,
          envelope.details,
        );
      }

      return new ApiError(
        error.status,
        error.status === 0 ? 'network_error' : 'http_error',
        DEFAULT_MESSAGES[error.status] ?? error.message,
      );
    }

    if (error instanceof Error) {
      return new ApiError(0, 'client_error', error.message);
    }

    return new ApiError(0, 'unknown_error', 'Une erreur inattendue est survenue.');
  }

  get fieldMessages(): Record<string, string> {
    const messages: Record<string, string> = {};
    for (const [field, value] of Object.entries(this.details ?? {})) {
      if (field === 'non_field_errors' || field === 'detail') {
        continue;
      }
      messages[field] = this.firstMessage(value);
    }
    return messages;
  }

  get nonFieldMessage(): string | null {
    const value =
      this.details?.['non_field_errors'] ??
      this.details?.['detail'] ??
      (this.code === 'validation_error' ? null : undefined);

    if (value === undefined || value === null) {
      return null;
    }

    if (Array.isArray(value) && value.length === 0) {
      return null;
    }

    return this.firstMessage(value);
  }

  private firstMessage(value: unknown): string {
    if (Array.isArray(value)) {
      return value.length ? String(value[0]) : 'Valeur non valide.';
    }
    if (typeof value === 'string') {
      return value;
    }
    return 'Valeur non valide.';
  }
}
