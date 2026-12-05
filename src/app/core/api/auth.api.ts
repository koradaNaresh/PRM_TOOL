import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { CurrentUser, GenericResponse, UserRole } from '../models/generic-response';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  login(email: string, role: UserRole = 'ROLE_ADMIN'): Observable<GenericResponse<{ accessToken: string; user: CurrentUser }>> {
    const user: CurrentUser = { id: 'usr-demo-01', name: email.split('@')[0] || 'Jordan Davis', email, role, organizationId: 'org-acme' };
    const accessToken = `mock.jwt.${btoa(JSON.stringify({ sub: user.id, role, exp: Date.now() + 3600000 }))}`;
    return of({ data: { accessToken, user }, success: true, message: 'Authenticated with mock provider', timestamp: new Date().toISOString(), correlationId: crypto.randomUUID() }).pipe(delay(500));
  }
}
