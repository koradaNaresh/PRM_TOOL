import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { roleGuard } from './role.guard';
import { AUTH_PROVIDER } from '../auth/auth-provider';

describe('roleGuard', () => {
  const configure = (router: Router) => TestBed.configureTestingModule({
    providers: [
      { provide: Router, useValue: router },
      { provide: AUTH_PROVIDER, useValue: { demoAccounts: [], login: jasmine.createSpy('login') } }
    ]
  });

  it('allows an admin to access an admin-only route', () => {
    localStorage.setItem('prm-access-token', 'mock.jwt.demo');
    localStorage.setItem('prm-user', JSON.stringify({ role: 'ROLE_ADMIN', email: 'admin@prm.demo' }));
    configure({ createUrlTree: jasmine.createSpy('createUrlTree') } as unknown as Router);
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['ROLE_ADMIN'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(result).toBeTrue();
  });

  it('redirects a non-admin from an admin-only route', () => {
    localStorage.setItem('prm-access-token', 'mock.jwt.demo');
    localStorage.setItem('prm-user', JSON.stringify({ role: 'ROLE_SUPPLIER', email: 'supplier@prm.demo' }));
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
