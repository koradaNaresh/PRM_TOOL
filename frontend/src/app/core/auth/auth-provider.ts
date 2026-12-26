import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { UserProfile, WorkspaceRole } from '../services/user-preferences.service';
import { GenericResponse } from '../models/generic-response';

export type BuyerSegment = 'B2B' | 'B2C';

export interface DemoAccount extends UserProfile {
  username: string;
  password: string;
  persona: string;
  buyerSegment?: BuyerSegment;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthSession {
  accessToken: string;
  user: UserProfile & { role: WorkspaceRole; buyerSegment?: BuyerSegment };
}

export abstract class AuthProvider {
  abstract readonly demoAccounts: readonly DemoAccount[];
  abstract login(credentials: LoginCredentials): Observable<GenericResponse<AuthSession>>;
}

export const AUTH_PROVIDER = new InjectionToken<AuthProvider>('PRM_AUTH_PROVIDER');
