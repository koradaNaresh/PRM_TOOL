import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ErrorBoundaryComponent } from './core/error-boundary/error-boundary.component';
import { UserPreferencesService, UserProfile } from './core/services/user-preferences.service';
import { LoadingIndicatorService } from './core/services/loading-indicator.service';
import { AuthSessionService } from './core/auth/auth-session.service';
import { UserRole } from './core/models/generic-response';

export interface NavigationItem {
  label: string;
  path: string;
  icon: string;
  roles?: readonly UserRole[];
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
  private readonly loadingIndicator = inject(LoadingIndicatorService);
  private readonly authSession = inject(AuthSessionService);
  protected readonly currentUrl = signal('/dashboard');
  protected readonly navigationLoading = signal(false);
  protected readonly isLoading = computed(() => this.navigationLoading() || this.loadingIndicator.isLoading());
  protected readonly menuOpen = signal(false);
  protected readonly profileMenuOpen = signal(false);
  protected readonly profileEditing = signal(false);
  protected readonly profileDraftName = signal('');
  protected readonly profileDraftOrganization = signal('');
  protected readonly profile = this.preferences.profile;
  protected readonly workspaceContext = computed(() => {
    const profile = this.profile();
    if (profile.role === 'ROLE_BUYER') return `${profile.buyerSegment ?? 'B2B'} BUYER WORKSPACE`;
    if (profile.role === 'ROLE_SUPPLIER') return 'SELLER WORKSPACE';
    if (profile.role === 'ROLE_ENGINEER') return 'ENGINEERING WORKSPACE';
    return 'ADMIN WORKSPACE';
  });
  protected readonly navigation = computed<NavigationGroup[]>(() => {
    const role = this.authSession.currentUser()?.role ?? this.profile().role;
    return this.allNavigation
      .map(group => ({ ...group, items: group.items.filter(item => !item.roles || item.roles.includes(role)) }))
      .filter(group => group.items.length > 0);
  });
  protected readonly darkMode = computed(() => this.preferences.theme() !== 'light');
  protected readonly rtl = computed(() => this.preferences.direction() === 'rtl');
  protected readonly isPublic = computed(() => {
    const path = this.currentUrl().split(/[?#]/, 1)[0];
    return ['/login', '/register', '/forgot-password'].includes(path);
  });
  protected readonly showWorkspace = computed(() => {
    const user = this.authSession.currentUser();
    return !!user && this.authSession.isAuthenticated() && !this.isPublic();
  });

  private readonly allNavigation: NavigationGroup[] = [
    { label: 'ONBOARDING', items: [{ label: 'Business verification', path: '/onboarding', icon: '✓', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER'] }] },
    { label: 'MARKETPLACE', items: [
      { label: 'Discover parts', path: '/storefront', icon: '⌕' },
      { label: 'Search', path: '/storefront/search', icon: '⌕' },
      { label: 'Compare parts', path: '/storefront/compare', icon: '⇄' },
      { label: 'BOM explorer', path: '/storefront/bom', icon: '▦' },
      { label: 'Requests for quote', path: '/rfq', icon: '◉' },
      { label: 'Cart', path: '/cart', icon: '▤', roles: ['ROLE_ADMIN', 'ROLE_BUYER'] }
    ] },
    { label: 'BUYING WORKSPACE', items: [
      { label: 'Orders', path: '/orders', icon: '▤', roles: ['ROLE_ADMIN', 'ROLE_BUYER', 'ROLE_SUPPLIER'] },
      { label: 'Invoices', path: '/invoices', icon: '▧', roles: ['ROLE_ADMIN', 'ROLE_BUYER', 'ROLE_SUPPLIER'] },
      { label: 'Disputes', path: '/disputes', icon: '⚑', roles: ['ROLE_ADMIN', 'ROLE_BUYER', 'ROLE_SUPPLIER'] },
      { label: 'Subscriptions', path: '/subscriptions', icon: '◷', roles: ['ROLE_ADMIN', 'ROLE_BUYER', 'ROLE_SUPPLIER'] }
    ] },
    { label: 'CRM WORKSPACE', items: [
      { label: 'Dashboard', path: '/dashboard', icon: '◫', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_ENGINEER'] },
      { label: 'Parts', path: '/crm/parts', icon: '▦', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_ENGINEER'] },
      { label: 'Relationships', path: '/crm/relationships', icon: '⇄', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_ENGINEER'] },
      { label: 'Policies', path: '/crm/policies', icon: '♧', roles: ['ROLE_ADMIN', 'ROLE_ENGINEER'] },
      { label: 'PRM Copilot', path: '/crm/assistant', icon: '✳', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_ENGINEER'] }
    ] },
    { label: 'SELLER CONSOLE', items: [
      { label: 'Listings', path: '/seller/listings', icon: '▣', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER'] },
      { label: 'Inventory', path: '/seller/inventory', icon: '▦', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER'] },
      { label: 'Fulfillment', path: '/seller/orders', icon: '▤', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER'] },
      { label: 'Shipping', path: '/seller/shipping', icon: '⇢', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER'] },
      { label: 'Billing', path: '/seller/billing', icon: '▧', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER'] },
      { label: 'Payouts', path: '/seller/payouts', icon: '＄', roles: ['ROLE_ADMIN', 'ROLE_SUPPLIER'] }
    ] },
    { label: 'INSIGHTS & SUPPORT', items: [
      { label: 'Analytics', path: '/analytics', icon: '▥' },
      { label: 'Messages', path: '/messages', icon: '▱' }
    ] },
    { label: 'ADMINISTRATION', items: [
      { label: 'Admin console', path: '/admin', icon: '⚙', roles: ['ROLE_ADMIN'] },
      { label: 'User management', path: '/admin/users', icon: '♙', roles: ['ROLE_ADMIN'] },
      { label: 'Moderation', path: '/admin/moderation', icon: '◈', roles: ['ROLE_ADMIN'] },
      { label: 'Disputes', path: '/admin/disputes', icon: '⚑', roles: ['ROLE_ADMIN'] },
      { label: 'Platform settings', path: '/admin/platform-settings', icon: '☷', roles: ['ROLE_ADMIN'] }
    ] }
  ];

  constructor() {
    this.currentUrl.set(this.router.url || '/dashboard');
    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      if (event instanceof NavigationStart) {
        this.navigationLoading.set(true);
      } else if (event instanceof NavigationEnd) {
        this.currentUrl.set(event.urlAfterRedirects);
        this.menuOpen.set(false);
        this.profileMenuOpen.set(false);
        this.navigationLoading.set(false);
      } else if (event instanceof NavigationCancel || event instanceof NavigationError || event instanceof NavigationSkipped) {
        this.navigationLoading.set(false);
      }
    });
  }

  protected pageTitle(): string {
    const active = this.navigation().flatMap(group => group.items).find(item => this.currentUrl().startsWith(item.path));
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

  protected signOut(): void {
    this.authSession.logout();
    void this.router.navigateByUrl('/login');
  }
}
