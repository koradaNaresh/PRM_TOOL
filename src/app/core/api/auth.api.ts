import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { AuthSession, LoginCredentials } from '../auth/auth-provider';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/auth';

  login(credentials: LoginCredentials): Observable<GenericResponse<AuthSession>> {
    return this.http.post<GenericResponse<AuthSession>>(`${this.baseUrl}/login`, credentials);
  }
}
