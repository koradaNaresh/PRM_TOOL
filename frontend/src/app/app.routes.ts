import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { UserRole } from './core/models/generic-response';

const ADMIN_SUPPLIER: UserRole[] = ['ROLE_ADMIN', 'ROLE_SUPPLIER'];
const ADMIN_BUYER_SUPPLIER_ROLES: UserRole[] = ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER'];
const ALL_WORKSPACE_ROLES: UserRole[] = ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER', 'ROLE_ENGINEER'];
const BUYER_ROLES: UserRole[] = ['ROLE_ADMIN', 'ROLE_BUYER'];
const CRM_ROLES: UserRole[] = ['ROLE_ADMIN', 'ROLE_ENGINEER', 'ROLE_SUPPLIER'];

const workspacePage = (title: string, section: string, entity = title, roles: UserRole[] = ALL_WORKSPACE_ROLES) => ({
  canActivate: [authGuard, roleGuard],
  data: { title, section, entity, roles },
  loadComponent: () => import('./features/workspace/workspace-page.component').then(module => module.WorkspacePageComponent)
});

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', loadComponent: () => import('./features/auth/auth-page.component').then(module => module.AuthPageComponent), data: { mode: 'login' } },
  { path: 'register', loadComponent: () => import('./features/auth/auth-page.component').then(module => module.AuthPageComponent), data: { mode: 'register' } },
  { path: 'forgot-password', loadComponent: () => import('./features/auth/auth-page.component').then(module => module.AuthPageComponent), data: { mode: 'forgot' } },
  { path: 'profile', canActivate: [authGuard], loadComponent: () => import('./features/profile/profile-preferences.component').then(module => module.ProfilePreferencesComponent) },
  { path: 'onboarding', canActivate: [authGuard], loadComponent: () => import('./features/onboarding/onboarding-page.component').then(module => module.OnboardingPageComponent) },
  { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(module => module.DashboardComponent) },
  { path: 'storefront', canActivate: [authGuard], data: { view: 'home' }, loadComponent: () => import('./features/marketplace/marketplace-page.component').then(module => module.MarketplacePageComponent) },
  { path: 'storefront/search', canActivate: [authGuard], data: { view: 'search' }, loadComponent: () => import('./features/marketplace/marketplace-page.component').then(module => module.MarketplacePageComponent) },
  { path: 'storefront/product/:id', canActivate: [authGuard], data: { view: 'detail' }, loadComponent: () => import('./features/marketplace/marketplace-page.component').then(module => module.MarketplacePageComponent) },
  { path: 'storefront/supplier/:id', canActivate: [authGuard], data: { view: 'supplier' }, loadComponent: () => import('./features/marketplace/marketplace-page.component').then(module => module.MarketplacePageComponent) },
  { path: 'storefront/bom', canActivate: [authGuard], data: { view: 'bom' }, loadComponent: () => import('./features/marketplace/marketplace-page.component').then(module => module.MarketplacePageComponent) },
  { path: 'storefront/compare', canActivate: [authGuard], data: { view: 'compare' }, loadComponent: () => import('./features/marketplace/marketplace-page.component').then(module => module.MarketplacePageComponent) },
  { path: 'rfq', canActivate: [authGuard, roleGuard], data: { view: 'rfq-list', roles: ALL_WORKSPACE_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'rfq/create', canActivate: [authGuard, roleGuard], data: { view: 'rfq-create', roles: ALL_WORKSPACE_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'rfq/quotes', canActivate: [authGuard, roleGuard], data: { view: 'quotes', roles: ALL_WORKSPACE_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'cart', canActivate: [authGuard, roleGuard], data: { view: 'cart', roles: BUYER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'checkout', canActivate: [authGuard, roleGuard], data: { view: 'checkout', roles: BUYER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'orders', canActivate: [authGuard, roleGuard], data: { view: 'orders', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'orders/disputes', canActivate: [authGuard, roleGuard], data: { view: 'disputes', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'orders/:id', canActivate: [authGuard, roleGuard], data: { view: 'order-detail', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'disputes', canActivate: [authGuard, roleGuard], data: { view: 'disputes', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'invoices', canActivate: [authGuard, roleGuard], data: { view: 'invoice', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'invoices/:id', canActivate: [authGuard, roleGuard], data: { view: 'invoice', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'crm', pathMatch: 'full', redirectTo: 'crm/dashboard' },
  { path: 'crm/dashboard', ...workspacePage('CRM overview', 'Relationships', 'Relationship health', CRM_ROLES) },
  { path: 'crm/parts', ...workspacePage('Parts catalog', 'Relationships', 'Managed parts', CRM_ROLES) },
  { path: 'crm/parts/:id', ...workspacePage('Part details', 'Relationships', 'Part specifications', CRM_ROLES) },
  { path: 'crm/relationships', ...workspacePage('Relationships', 'Relationships', 'Business relationships', CRM_ROLES) },
  { path: 'crm/relationships/:id', ...workspacePage('Relationship details', 'Relationships', 'Relationship activity', CRM_ROLES) },
  { path: 'crm/policies', ...workspacePage('Policies', 'Relationships', 'Access policies', ['ROLE_ADMIN', 'ROLE_ENGINEER']) },
  { path: 'crm/policies/new', ...workspacePage('New policy', 'Relationships', 'Policy conditions', ['ROLE_ADMIN', 'ROLE_ENGINEER']) },
  { path: 'crm/assistant', ...workspacePage('AI assistant', 'Relationships', 'Suggested actions', CRM_ROLES) },
  { path: 'crm/analytics', ...workspacePage('CRM analytics', 'Analytics', 'Customer insights', CRM_ROLES) },
  { path: 'seller/listings', ...workspacePage('Listings', 'Seller console', 'Active listings', ADMIN_SUPPLIER) },
  { path: 'seller/inventory', ...workspacePage('Inventory', 'Seller console', 'Inventory levels', ADMIN_SUPPLIER) },
  { path: 'seller/orders', ...workspacePage('Fulfillment', 'Seller console', 'Orders to fulfill', ADMIN_SUPPLIER) },
  { path: 'seller/shipping', ...workspacePage('Shipping', 'Seller console', 'Shipment tracking', ADMIN_SUPPLIER) },
  { path: 'seller/billing', ...workspacePage('Billing', 'Seller console', 'Billing activity', ADMIN_SUPPLIER) },
  { path: 'seller/payouts', ...workspacePage('Payouts', 'Seller console', 'Payout ledger', ADMIN_SUPPLIER) },
  { path: 'admin', pathMatch: 'full', ...workspacePage('Admin console', 'Administration', 'Platform overview', ['ROLE_ADMIN']) },
  { path: 'admin/disputes', ...workspacePage('Disputes', 'Administration', 'Open disputes', ['ROLE_ADMIN']) },
  { path: 'admin/moderation', ...workspacePage('Moderation', 'Administration', 'Review queue', ['ROLE_ADMIN']) },
  { path: 'admin/platform-settings', ...workspacePage('Platform settings', 'Administration', 'Workspace controls', ['ROLE_ADMIN']) },
  { path: 'admin/users', ...workspacePage('User management', 'Administration', 'Team members', ['ROLE_ADMIN']) },
  { path: 'messages', ...workspacePage('Messages', 'Communication', 'Recent conversations') },
  { path: 'subscriptions', canActivate: [authGuard, roleGuard], data: { view: 'subscriptions', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'usage-billing', canActivate: [authGuard, roleGuard], data: { view: 'usage', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'marketplace/split-payout', canActivate: [authGuard, roleGuard], data: { view: 'split', roles: ADMIN_BUYER_SUPPLIER_ROLES }, loadComponent: () => import('./features/commerce/commerce-page.component').then(module => module.CommercePageComponent) },
  { path: 'analytics', ...workspacePage('Analytics', 'Analytics', 'Marketplace performance') },
  { path: 'not-found', ...workspacePage('Page not found', 'System', 'Quick links') },
  { path: '**', redirectTo: 'not-found' }
];
