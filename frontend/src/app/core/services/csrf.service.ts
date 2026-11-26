import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, of, shareReplay, tap } from 'rxjs';

import { CsrfResponse } from '../models/auth.model';
import { ApiClient } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class CsrfService {
  private readonly api = inject(ApiClient);
  private readonly tokenSignal = signal<string | null>(null);
  private pending$: Observable<string> | null = null;

  readonly token = this.tokenSignal.asReadonly();

  ensureToken(force = false): Observable<string> {
    const current = this.tokenSignal();
    if (!force && current) {
      return of(current);
    }
    if (this.pending$) {
      return this.pending$;
    }

    this.pending$ = this.api.get<CsrfResponse>('/auth/csrf/').pipe(
      map((response) => response.csrf_token),
      tap((token) => this.tokenSignal.set(token)),
      finalize(() => {
        this.pending$ = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.pending$;
  }

  setToken(token: string): void {
    this.tokenSignal.set(token);
  }

  clear(): void {
    this.tokenSignal.set(null);
  }
}
