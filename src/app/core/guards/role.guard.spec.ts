import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { roleGuard } from './role.guard';
import { AUTH_PROVIDER } from '../auth/auth-provider';

describe('roleGuard', () => {
  const setSession = (role: string, email: string) => {
    localStorage.setItem('prm-access-token', `mock.jwt.${btoa(JSON.stringify({ sub: 'test-user', role, exp: Date.now() + 60_000, mock: true }))}`);
    localStorage.setItem('prm-user', JSON.stringify({ id: 'test-user', role, email }));
  };

  const configure = (router: Router) => TestBed.configureTestingModule({
    providers: [
      { provide: Router, useValue: router },
      { provide: AUTH_PROVIDER, useValue: { demoAccounts: [], login: jasmine.createSpy('login') } }
    ]
  });

  it('allows an admin to access an admin-only route', () => {
    setSession('ROLE_ADMIN', 'admin@prm.demo');
    configure({ createUrlTree: jasmine.createSpy('createUrlTree') } as unknown as Router);
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['ROLE_ADMIN'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(result).toBeTrue();
  });

  it('redirects a non-admin from an admin-only route', () => {
    setSession('ROLE_SUPPLIER', 'supplier@prm.demo');
    const router = { createUrlTree: jasmine.createSpy('createUrlTree').and.returnValue({ redirect: '/not-found' }) };
    configure(router as unknown as Router);
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['ROLE_ADMIN'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(result as unknown).toEqual({ redirect: '/not-found' });
  });

  it('sends unauthenticated users to login before checking role access', () => {
    localStorage.removeItem('prm-access-token');
    localStorage.removeItem('prm-user');
    const router = { createUrlTree: jasmine.createSpy('createUrlTree').and.returnValue({ redirect: '/login' }) };
    configure(router as unknown as Router);
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['ROLE_ADMIN'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(result as unknown).toEqual({ redirect: '/login' });
  });
});
