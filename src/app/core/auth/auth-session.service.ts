import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { catchError, Observable, tap, throwError } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { UserPreferencesService, UserProfile } from '../services/user-preferences.service';
import { AUTH_PROVIDER, AuthSession, LoginCredentials } from './auth-provider';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly provider = inject(AUTH_PROVIDER);
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly preferences = inject(UserPreferencesService);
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
    return !!this.document.defaultView?.localStorage.getItem('prm-access-token') && this.readStoredUser() !== null;
  }

  hasRole(roles: readonly string[]): boolean {
    const user = this.readStoredUser();
    return !!user && roles.includes(user.role);
  }

  logout(): void {
    if (!this.browser) return;
    this.document.defaultView?.localStorage.removeItem('prm-access-token');
    this.document.defaultView?.localStorage.removeItem('prm-user');
    this.currentUser.set(null);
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
      return parsed && typeof parsed.role === 'string' && typeof parsed.email === 'string' ? parsed : null;
    } catch {
      return null;
    }
  }
}
