import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { UserPreferencesService, UserProfile } from '../services/user-preferences.service';
import { AUTH_PROVIDER, AuthSession, LoginCredentials } from './auth-provider';
import { AuthApi } from '../api/auth.api';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly provider = inject(AUTH_PROVIDER);
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly preferences = inject(UserPreferencesService);
  private readonly authApi = inject(AuthApi);
  private refreshRequest: Observable<GenericResponse<AuthSession>> | null = null;
  readonly currentUser = signal<UserProfile | null>(null);

  constructor() {
    if (this.browser) this.restoreSession();
  }

  get demoAccounts() { return this.provider.demoAccounts; }

  login(credentials: LoginCredentials): Observable<GenericResponse<AuthSession>> {
    return this.provider.login(credentials).pipe(
      tap(response => this.saveSession(response.data)),
      catchError((error: unknown) => throwError(() => error))
    );
  }

  isAuthenticated(): boolean {
    if (!this.browser) return false;
    const token = this.document.defaultView?.localStorage.getItem('prm-access-token');
    const user = this.readStoredUser();
    return !!token && !!user && this.isValidStoredToken(token, user);
  }

  ensureAuthenticated(): Observable<boolean> {
    if (this.isAuthenticated()) return of(true);
    if (!this.browser) return of(false);
    const token = this.document.defaultView?.localStorage.getItem('prm-access-token');
    if (!token || token.startsWith('mock.jwt.')) return of(false);

    return this.refreshSession().pipe(
      map(() => true),
      catchError(() => {
        this.logout();
        return of(false);
      })
    );
  }

  refreshSession(): Observable<GenericResponse<AuthSession>> {
    if (!this.refreshRequest) {
      this.refreshRequest = this.authApi.refresh().pipe(
        tap(response => this.saveSession(response.data)),
        finalize(() => this.refreshRequest = null),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }
    return this.refreshRequest;
  }

  hasRole(roles: readonly string[]): boolean {
    const user = this.currentUser();
    return !!user && (user.roles ?? [user.role]).some(role => roles.includes(role));
  }

  logout(): void {
    if (!this.browser) return;
    const storage = this.document.defaultView?.localStorage;
    const token = storage?.getItem('prm-access-token');
    storage?.removeItem('prm-access-token');
    this.document.defaultView?.localStorage.removeItem('prm-user');
    this.currentUser.set(null);
    if (token && !token.startsWith('mock.jwt.')) {
      this.authApi.logout().subscribe({
        error: (error: unknown) => console.error('Backend logout failed.', error)
      });
    }
  }

  private saveSession(session: AuthSession): void {
    if (!this.browser) return;
    this.document.defaultView?.localStorage.setItem('prm-access-token', session.accessToken);
    this.document.defaultView?.localStorage.setItem('prm-user', JSON.stringify(session.user));
    this.currentUser.set(session.user);
    this.preferences.setProfile(session.user);
  }

  private restoreSession(): void {
    const user = this.readStoredUser();
    this.currentUser.set(user);
    if (user) this.preferences.setProfile(user);
  }

  private readStoredUser(): UserProfile | null {
    if (!this.browser) return null;
    try {
      const value = this.document.defaultView?.localStorage.getItem('prm-user');
      if (!value) return null;
      const parsed = JSON.parse(value) as UserProfile;
      const validRoles = ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER', 'ROLE_ENGINEER'];
      return parsed && validRoles.includes(parsed.role) && typeof parsed.email === 'string' ? parsed : null;
    } catch {
      return null;
    }
  }

  private isValidStoredToken(token: string, user: UserProfile): boolean {
    try {
      if (token.startsWith('mock.jwt.')) {
        const claims = JSON.parse(atob(token.slice('mock.jwt.'.length))) as {
          sub?: string;
          role?: string;
          exp?: number;
          mock?: boolean;
        };
        return claims.mock === true && claims.sub === user.id &&
          claims.role === user.role && typeof claims.exp === 'number' &&
          claims.exp > Date.now();
      }

      const payload = token.split('.')[1];
      if (!payload) return false;
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as {
        sub?: string;
        exp?: number;
      };
      return claims.sub === user.id && typeof claims.exp === 'number' &&
        claims.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }
}
