import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ErrorBoundaryComponent } from './core/error-boundary/error-boundary.component';
import { UserPreferencesService, UserProfile } from './core/services/user-preferences.service';
import { AuthSessionService } from './core/auth/auth-session.service';

export interface NavigationItem {
  label: string;
  path: string;
  icon: string;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ErrorBoundaryComponent, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly preferences = inject(UserPreferencesService);
  private readonly authSession = inject(AuthSessionService);
  protected readonly currentUrl = signal('/dashboard');
  protected readonly menuOpen = signal(false);
  protected readonly profileMenuOpen = signal(false);
  protected readonly profileEditing = signal(false);
  protected readonly profileDraftName = signal('');
  protected readonly profileDraftOrganization = signal('');
  protected readonly profile = this.preferences.profile;
  protected readonly darkMode = computed(() => this.preferences.theme() !== 'light');
  protected readonly rtl = computed(() => this.preferences.direction() === 'rtl');
  protected readonly isPublic = computed(() => ['/login', '/register', '/forgot-password'].includes(this.currentUrl()));

  protected readonly navigation: NavigationGroup[] = [
    { label: 'ONBOARDING', items: [{ label: 'Business verification', path: '/onboarding', icon: '✓' }] },
    { label: 'MARKETPLACE', items: [{ label: 'Discover parts', path: '/storefront', icon: '⌕' }, { label: 'Search', path: '/storefront/search', icon: '⌕' }, { label: 'Compare parts', path: '/storefront/compare', icon: '⇄' }, { label: 'BOM explorer', path: '/storefront/bom', icon: '▦' }, { label: 'Requests for quote', path: '/rfq', icon: '◉' }, { label: 'Cart', path: '/cart', icon: '▤' }] },
    { label: 'CRM WORKSPACE', items: [{ label: 'Dashboard', path: '/dashboard', icon: '◫' }, { label: 'Parts', path: '/crm/parts', icon: '▦' }, { label: 'Relationships', path: '/crm/relationships', icon: '⇄' }] },
    { label: 'SELLER CONSOLE', items: [{ label: 'Listings', path: '/seller/listings', icon: '▣' }, { label: 'Orders', path: '/orders', icon: '▤' }, { label: 'Shipping', path: '/seller/shipping', icon: '⇢' }, { label: 'Billing', path: '/seller/billing', icon: '▧' }, { label: 'Payouts', path: '/seller/payouts', icon: '＄' }, { label: 'Policies', path: '/crm/policies', icon: '♧' }] },
    { label: 'INSIGHTS & SUPPORT', items: [{ label: 'Analytics', path: '/crm/analytics', icon: '▥' }, { label: 'Messages', path: '/messages', icon: '▱' }] },
    { label: 'ADMINISTRATION', items: [{ label: 'Admin console', path: '/admin', icon: '⚙' }, { label: 'Moderation', path: '/admin/moderation', icon: '◈' }, { label: 'Disputes', path: '/admin/disputes', icon: '⚑' }, { label: 'Platform settings', path: '/admin/platform-settings', icon: '☷' }] }
  ];
  constructor() {
    this.currentUrl.set(this.router.url || '/dashboard');
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      this.currentUrl.set(event.urlAfterRedirects);
      this.menuOpen.set(false);
      this.profileMenuOpen.set(false);
    });
  }

  protected pageTitle(): string {
    const active = this.navigation.flatMap(group => group.items).find(item => this.currentUrl().startsWith(item.path));
    return active?.label ?? (this.currentUrl().includes('/product/') ? 'Part details' : 'Overview');
  }

  protected toggleTheme(): void {
    this.preferences.toggleTheme();
  }

  protected toggleDirection(): void {
    this.preferences.toggleDirection();
  }

  protected toggleProfileMenu(): void {
    this.profileMenuOpen.update(open => !open);
    this.profileEditing.set(false);
  }

  protected editProfile(): void {
    this.profileDraftName.set(this.profile().name);
    this.profileDraftOrganization.set(this.profile().organization);
    this.profileEditing.set(true);
  }

  protected saveProfile(): void {
    this.preferences.setProfile({ name: this.profileDraftName().trim() || this.profile().name, organization: this.profileDraftOrganization().trim() || this.profile().organization });
    this.profileEditing.set(false);
  }

  protected displayName(profile: UserProfile): string {
    return profile.name || profile.email.split('@')[0] || 'PRM User';
  }

  protected initials(profile: UserProfile): string {
    return this.displayName(profile).split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
  }

  protected roleLabel(role: string): string {
    return role.replace('ROLE_', '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());
  }

  protected profileRoleLabel(profile: UserProfile): string {
    return profile.buyerSegment ? `${this.roleLabel(profile.role)} · ${profile.buyerSegment}` : this.roleLabel(profile.role);
  }

  protected canAccess(path: string): boolean {
    const user = this.authSession.currentUser();
    if (!user) return false;
    if (path === '/onboarding') return user.role === 'ROLE_ADMIN' || user.role === 'ROLE_SUPPLIER';
    if (path === '/cart' || path === '/checkout') return user.role === 'ROLE_ADMIN' || user.role === 'ROLE_BUYER';
    if (path.startsWith('/rfq')) return ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER', 'ROLE_ENGINEER'].includes(user.role);
    if (path.startsWith('/storefront')) return true;
    if (path.startsWith('/admin')) return user.role === 'ROLE_ADMIN';
    if (path.startsWith('/seller/')) return user.role === 'ROLE_ADMIN' || user.role === 'ROLE_SUPPLIER';
    if (path.startsWith('/crm/policies')) return user.role === 'ROLE_ADMIN' || user.role === 'ROLE_ENGINEER';
    if (path.startsWith('/crm/')) return ['ROLE_ADMIN', 'ROLE_ENGINEER', 'ROLE_SUPPLIER'].includes(user.role);
    if (path === '/cart' || path === '/checkout') return user.role === 'ROLE_ADMIN' || user.role === 'ROLE_BUYER';
    if (path === '/orders' || path === '/invoices' || path.startsWith('/orders/') || path.startsWith('/invoices/')) return ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER'].includes(user.role);
    if (path === '/subscriptions' || path === '/usage-billing' || path === '/seller/billing') return ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER'].includes(user.role);
    return true;
  }

  protected signOut(): void {
    this.authSession.logout();
    void this.router.navigateByUrl('/login');
  }
}
