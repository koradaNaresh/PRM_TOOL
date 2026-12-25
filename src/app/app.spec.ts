import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AUTH_PROVIDER } from './core/auth/auth-provider';
import { MockAuthProvider } from './core/auth/mock-auth.provider';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), { provide: AUTH_PROVIDER, useClass: MockAuthProvider }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('shows only the public route when there is no authenticated session', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.sidebar')).toBeNull();
    expect(compiled.querySelector('.topbar')).toBeNull();
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('shows buyer navigation without seller or admin-only options', async () => {
    const user = { id: 'buyer-1', name: 'Buyer', email: 'buyer@prm.demo', organization: 'Apex Manufacturing', role: 'ROLE_BUYER', buyerSegment: 'B2C' };
    const claims = { sub: user.id, role: user.role, exp: Date.now() + 60_000, mock: true };
    localStorage.setItem('prm-access-token', `mock.jwt.${btoa(JSON.stringify(claims))}`);
    localStorage.setItem('prm-user', JSON.stringify(user));

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.nav-link')].map(link => link.querySelectorAll('span')[1]?.textContent?.trim());
    localStorage.removeItem('prm-access-token');
    localStorage.removeItem('prm-user');

    expect(links).toContain('Cart');
    expect(links).toContain('Orders');
    expect(links).not.toContain('Listings');
    expect(links).not.toContain('Admin console');
    expect((fixture.nativeElement as HTMLElement).querySelector('.workspace-switcher')?.textContent).toContain('B2C BUYER WORKSPACE');
  });
});
