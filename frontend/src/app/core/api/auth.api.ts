import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { AuthSession, LoginCredentials } from '../auth/auth-provider';
import { WorkspaceRole } from '../services/user-preferences.service';

interface ApiAuthSession {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    organization: string;
    role: WorkspaceRole;
    roles: WorkspaceRole[];
    permissions: string[];
    partnerId: string | null;
    buyerSegment: 'B2B' | 'B2C' | null;
  };
}

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/auth';

  login(credentials: LoginCredentials): Observable<GenericResponse<AuthSession>> {
    return this.http
      .post<GenericResponse<ApiAuthSession>>(`${this.baseUrl}/login`, credentials, { withCredentials: true })
      .pipe(map(response => this.toAuthSession(response)));
  }

  refresh(): Observable<GenericResponse<AuthSession>> {
    return this.http
      .post<GenericResponse<ApiAuthSession>>(`${this.baseUrl}/refresh`, {}, { withCredentials: true })
      .pipe(map(response => this.toAuthSession(response)));
  }

  register(input: {
    name: string;
    email: string;
    password: string;
    organization: string;
    buyerSegment: 'B2B' | 'B2C';
  }): Observable<GenericResponse<{ id: string; email: string; status: string }>> {
    return this.http.post<
      GenericResponse<{ id: string; email: string; status: string }>
    >(`${this.baseUrl}/register`, input);
  }

  logout(): Observable<GenericResponse<null>> {
    return this.http.post<GenericResponse<null>>(
      `${this.baseUrl}/logout`,
      {},
      { withCredentials: true },
    );
  }

  private toAuthSession(response: GenericResponse<ApiAuthSession>): GenericResponse<AuthSession> {
    return {
      ...response,
      data: {
        accessToken: response.data.accessToken,
        user: {
          ...response.data.user,
          buyerSegment: response.data.user.buyerSegment ?? undefined,
        },
      },
    };
  }
}
