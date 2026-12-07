import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, firstValueFrom, map, of, switchMap, tap } from 'rxjs';

import { AuthStatus, LoginCredentials, LoginResponse, User } from '../models/auth.model';
import { CsrfService } from './csrf.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly csrf = inject(CsrfService);

  private readonly userSignal = signal<User | null>(null);
  private readonly statusSignal = signal<AuthStatus>('loading');

  readonly user = this.userSignal.asReadonly();
  readonly status = this.statusSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.statusSignal() === 'authenticated');
  readonly isStaff = computed(() => {
    const user = this.userSignal();
    return !!user && (user.is_staff || user.is_superuser);
  });
  readonly isSuperuser = computed(() => !!this.userSignal()?.is_superuser);
  readonly roleLabel = computed(() => {
    const role = this.userSignal()?.role;
    if (role === 'superuser') {
      return 'Administrateur';
    }
    if (role === 'staff') {
      return 'Personnel';
    }
    return 'Membre';
  });

  async bootstrap(): Promise<void> {
    try {
      await firstValueFrom(this.csrf.ensureToken().pipe(catchError(() => of(''))));
      const user = await firstValueFrom(this.http.get<User>('/api/auth/me/'));
      this.setUser(user);
    } catch {
      this.clearSession();
    }
  }

  login(credentials: LoginCredentials): Observable<User> {
    return this.csrf.ensureToken().pipe(
      switchMap(() => this.http.post<LoginResponse>('/api/auth/login/', credentials)),
      tap((response) => {
        this.csrf.setToken(response.csrf_token);
        this.setUser(response.user);
      }),
      map((response) => response.user),
    );
  }

  logout(): Observable<void> {
    return this.http
      .post<void>('/api/auth/logout/', {})
      .pipe(tap(() => this.clearSession()));
  }

  refreshUser(): Observable<User> {
    return this.http.get<User>('/api/auth/me/').pipe(tap((user) => this.setUser(user)));
  }

  clearSession(): void {
    this.userSignal.set(null);
    this.statusSignal.set('anonymous');
    this.csrf.clear();
  }

  private setUser(user: User): void {
    this.userSignal.set(user);
    this.statusSignal.set('authenticated');
  }
}
