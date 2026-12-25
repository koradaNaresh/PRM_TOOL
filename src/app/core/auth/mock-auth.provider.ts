import { Injectable } from '@angular/core';
import { delay, map, Observable, of, throwError } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { AuthProvider, AuthSession, DemoAccount, LoginCredentials } from './auth-provider';

const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { id: 'usr-admin-01', name: 'Jordan Davis', email: 'admin@prm.demo', username: 'admin@prm.demo', password: 'PRMAdmin!2026', organization: 'PRM Operations', role: 'ROLE_ADMIN', persona: 'Platform administrator' },
  { id: 'usr-supplier-01', name: 'Alex Morgan', email: 'supplier@prm.demo', username: 'supplier@prm.demo', password: 'PRMSupplier!2026', organization: 'Northstar Robotics', role: 'ROLE_SUPPLIER', persona: 'Marketplace supplier' },
  { id: 'usr-buyer-01', name: 'Taylor Kim', email: 'buyer@prm.demo', username: 'buyer@prm.demo', password: 'PRMBuyer!2026', organization: 'Apex Manufacturing', role: 'ROLE_BUYER', persona: 'OEM / commercial buyer', buyerSegment: 'B2B' },
  { id: 'usr-b2c-buyer-01', name: 'Casey Rivera', email: 'consumer@prm.demo', username: 'consumer@prm.demo', password: 'PRMConsumer!2026', organization: 'Independent Buyer', role: 'ROLE_BUYER', persona: 'B2C buyer', buyerSegment: 'B2C' },
  { id: 'usr-engineer-01', name: 'Mia Chen', email: 'engineer@prm.demo', username: 'engineer@prm.demo', password: 'PRMEngineer!2026', organization: 'Vertex Design Studio', role: 'ROLE_ENGINEER', persona: 'Design engineer / maker', buyerSegment: 'B2C' }
];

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
