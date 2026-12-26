import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthApi } from '../api/auth.api';
import { GenericResponse } from '../models/generic-response';
import { AuthProvider, AuthSession, DemoAccount, LoginCredentials } from './auth-provider';

@Injectable({ providedIn: 'root' })
export class ApiAuthProvider extends AuthProvider {
  readonly demoAccounts: readonly DemoAccount[] = [];
  private readonly authApi = inject(AuthApi);

  login(credentials: LoginCredentials): Observable<GenericResponse<AuthSession>> {
    return this.authApi.login(credentials);
  }
}
