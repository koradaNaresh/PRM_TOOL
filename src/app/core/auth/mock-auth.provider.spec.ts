import { TestBed } from '@angular/core/testing';
import { MockAuthProvider } from './mock-auth.provider';

describe('MockAuthProvider', () => {
  beforeEach(() => TestBed.configureTestingModule({}));

  it('exposes four deck-aligned personas including B2B and B2C buyer segments', () => {
    const provider = TestBed.inject(MockAuthProvider);
    expect(provider.demoAccounts.map(account => account.role)).toEqual(['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER', 'ROLE_ENGINEER']);
    expect(provider.demoAccounts.find(account => account.role === 'ROLE_BUYER')?.buyerSegment).toBe('B2B');
    expect(provider.demoAccounts.find(account => account.role === 'ROLE_ENGINEER')?.buyerSegment).toBe('B2C');
  });

  it('rejects invalid demo credentials', (done) => {
    const provider = TestBed.inject(MockAuthProvider);
    provider.login({ username: 'admin@prm.demo', password: 'wrong-password' }).subscribe({
      error: (reason: unknown) => {
        expect(reason instanceof Error ? reason.message : '').toContain('Username or password is incorrect');
        done();
      }
    });
  });
});
