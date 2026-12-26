import { Injectable } from '@angular/core';
import { delay, map, Observable, of, throwError } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { AuthProvider, AuthSession, DemoAccount, LoginCredentials } from './auth-provider';
import { DEMO_ACCOUNTS } from './demo-accounts';

@Injectable({ providedIn: 'root' })
export class MockAuthProvider extends AuthProvider {
  readonly demoAccounts = DEMO_ACCOUNTS;

  login(credentials: LoginCredentials): Observable<GenericResponse<AuthSession>> {
    const account = this.demoAccounts.find(item => item.username.toLowerCase() === credentials.username.trim().toLowerCase() && item.password === credentials.password);
    if (!account) return throwError(() => new Error('Username or password is incorrect. Choose a demo account below to try a role.'));

    return of(account).pipe(
      delay(350),
      map(user => {
        const session: AuthSession = {
          accessToken: this.createDemoToken(user),
          user: { id: user.id, name: user.name, email: user.email, organization: user.organization, role: user.role, buyerSegment: user.buyerSegment }
        };
        return {
          data: session,
          success: true,
          message: 'Authenticated with the local demo provider',
          timestamp: new Date().toISOString(),
          correlationId: this.newId()
        };
      })
    );
  }

  private createDemoToken(user: DemoAccount): string {
    const claims = { sub: user.id, role: user.role, org: user.organization, exp: Date.now() + 8 * 60 * 60 * 1000, mock: true };
    return `mock.jwt.${btoa(JSON.stringify(claims))}`;
  }

  private newId(): string {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `prm-${Date.now()}`;
  }
}
