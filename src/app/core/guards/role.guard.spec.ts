import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  it('allows an admin to access an admin-only route', () => {
    localStorage.setItem('prm-user', JSON.stringify({ role: 'ROLE_ADMIN' }));
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: { createUrlTree: jasmine.createSpy('createUrlTree') } }] });
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['ROLE_ADMIN'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(result).toBeTrue();
  });

  it('redirects a non-admin from an admin-only route', () => {
    localStorage.setItem('prm-user', JSON.stringify({ role: 'ROLE_SUPPLIER' }));
    const router = { createUrlTree: jasmine.createSpy('createUrlTree').and.returnValue({ redirect: '/dashboard' }) };
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: router }] });
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['ROLE_ADMIN'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(result as unknown).toEqual({ redirect: '/dashboard' });
  });
});
