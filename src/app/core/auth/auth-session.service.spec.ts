import { TestBed } from '@angular/core/testing';
import { AUTH_PROVIDER } from './auth-provider';
import { AuthSessionService } from './auth-session.service';
import { MockAuthProvider } from './mock-auth.provider';

describe('AuthSessionService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [{ provide: AUTH_PROVIDER, useClass: MockAuthProvider }] });
  });

  it('creates a supplier session through the mock auth provider', (done) => {
    const session = TestBed.inject(AuthSessionService);
    session.login({ username: 'supplier@prm.demo', password: 'PRMSupplier!2026' }).subscribe({
      next: result => {
        expect(result.data.user.role).toBe('ROLE_SUPPLIER');
        expect(session.currentUser()?.organization).toBe('Northstar Robotics');
        expect(session.isAuthenticated()).toBeTrue();
        done();
      },
      error: done.fail
    });
  });

  it('clears the demo token and profile on logout', (done) => {
    const session = TestBed.inject(AuthSessionService);
    session.login({ username: 'buyer@prm.demo', password: 'PRMBuyer!2026' }).subscribe({
      next: () => {
        session.logout();
        expect(session.isAuthenticated()).toBeFalse();
        expect(session.currentUser()).toBeNull();
        expect(localStorage.getItem('prm-access-token')).toBeNull();
        done();
      },
      error: done.fail
    });
  });
});
