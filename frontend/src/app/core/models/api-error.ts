import { HttpErrorResponse } from '@angular/common/http';

import { ApiErrorEnvelope } from './api.model';

const DEFAULT_MESSAGES: Record<number, string> = {
  0: 'Unable to reach the server. Check your connection and try again.',
  400: 'Please correct the highlighted fields.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  405: 'This action is not supported.',
  409: 'The request conflicts with the current state of the resource.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'The server encountered an unexpected error.',
  502: 'The server is temporarily unavailable.',
  503: 'The service is temporarily unavailable.',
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

    return new ApiError(0, 'unknown_error', 'An unexpected error occurred.');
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
      return value.length ? String(value[0]) : 'Invalid value.';
    }
    if (typeof value === 'string') {
      return value;
    }
    return 'Invalid value.';
  }
}
