import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { UserRole } from './core/models/generic-response';

const ADMIN_SUPPLIER: UserRole[] = ['ROLE_ADMIN', 'ROLE_SUPPLIER'];
const ADMIN_BUYER_SUPPLIER: UserRole[] = ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER'];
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
  { path: 'onboarding', ...workspacePage('Onboarding', 'Setup', 'Organizations', ['ROLE_ADMIN', 'ROLE_SUPPLIER']) },
  { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(module => module.DashboardComponent) },
  { path: 'storefront', ...workspacePage('Discover parts', 'Marketplace', 'Featured parts') },
  { path: 'storefront/search', ...workspacePage('Search', 'Marketplace', 'Parts catalog') },
  { path: 'storefront/product/:id', ...workspacePage('Part details', 'Marketplace', 'Part specifications') },
  { path: 'storefront/supplier/:id', ...workspacePage('Supplier profile', 'Marketplace', 'Supplier listings') },
  { path: 'rfq', ...workspacePage('Requests for quote', 'Marketplace', 'Open RFQs') },
  { path: 'rfq/create', ...workspacePage('Create RFQ', 'Marketplace', 'RFQ line items') },
  { path: 'rfq/quotes', ...workspacePage('Quote comparison', 'Marketplace', 'Supplier quotes') },
  { path: 'cart', ...workspacePage('Shopping cart', 'Marketplace', 'Cart items', BUYER_ROLES) },
  { path: 'checkout', ...workspacePage('Checkout', 'Marketplace', 'Order summary', BUYER_ROLES) },
  { path: 'orders', ...workspacePage('Orders', 'Commerce', 'Recent orders', ADMIN_BUYER_SUPPLIER) },
  { path: 'orders/:id', ...workspacePage('Order details', 'Commerce', 'Order lifecycle', ADMIN_BUYER_SUPPLIER) },
  { path: 'invoices', ...workspacePage('Invoices', 'Finance', 'Recent invoices', ADMIN_BUYER_SUPPLIER) },
  { path: 'invoices/:id', ...workspacePage('Invoice details', 'Finance', 'Invoice lines', ADMIN_BUYER_SUPPLIER) },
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
  { path: 'subscriptions', ...workspacePage('Subscriptions', 'Finance', 'Active plans', ADMIN_BUYER_SUPPLIER) },
  { path: 'usage-billing', ...workspacePage('Usage billing', 'Finance', 'Metered usage events', ADMIN_BUYER_SUPPLIER) },
  { path: 'analytics', ...workspacePage('Analytics', 'Analytics', 'Marketplace performance') },
  { path: 'not-found', ...workspacePage('Page not found', 'System', 'Quick links') },
  { path: '**', redirectTo: 'not-found' }
];
