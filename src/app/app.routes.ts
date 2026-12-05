import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { UserRole } from './core/models/generic-response';

const workspacePage = (title: string, section: string, entity = title, roles?: UserRole[]) => ({
  canActivate: roles ? [authGuard, roleGuard] : [authGuard],
  data: { title, section, entity, roles },
  loadComponent: () => import('./features/workspace/workspace-page.component').then(module => module.WorkspacePageComponent)
});

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', loadComponent: () => import('./features/auth/auth-page.component').then(module => module.AuthPageComponent), data: { mode: 'login' } },
  { path: 'register', loadComponent: () => import('./features/auth/auth-page.component').then(module => module.AuthPageComponent), data: { mode: 'register' } },
  { path: 'forgot-password', loadComponent: () => import('./features/auth/auth-page.component').then(module => module.AuthPageComponent), data: { mode: 'forgot' } },
  { path: 'onboarding', ...workspacePage('Onboarding', 'Setup', 'Organizations') },
  { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(module => module.DashboardComponent) },
  { path: 'storefront', ...workspacePage('Discover parts', 'Marketplace', 'Featured parts') },
  { path: 'storefront/search', ...workspacePage('Search', 'Marketplace', 'Parts catalog') },
  { path: 'storefront/product/:id', ...workspacePage('Part details', 'Marketplace', 'Part specifications') },
  { path: 'storefront/supplier/:id', ...workspacePage('Supplier profile', 'Marketplace', 'Supplier listings') },
  { path: 'rfq', ...workspacePage('Requests for quote', 'Marketplace', 'Open RFQs') },
  { path: 'rfq/create', ...workspacePage('Create RFQ', 'Marketplace', 'RFQ line items') },
  { path: 'rfq/quotes', ...workspacePage('Quote comparison', 'Marketplace', 'Supplier quotes') },
  { path: 'cart', ...workspacePage('Shopping cart', 'Marketplace', 'Cart items') },
  { path: 'checkout', ...workspacePage('Checkout', 'Marketplace', 'Order summary') },
  { path: 'orders', ...workspacePage('Orders', 'Commerce', 'Recent orders') },
  { path: 'orders/:id', ...workspacePage('Order details', 'Commerce', 'Order lifecycle') },
  { path: 'invoices', ...workspacePage('Invoices', 'Finance', 'Recent invoices') },
  { path: 'invoices/:id', ...workspacePage('Invoice details', 'Finance', 'Invoice lines') },
  { path: 'crm', pathMatch: 'full', redirectTo: 'crm/dashboard' },
  { path: 'crm/dashboard', ...workspacePage('CRM overview', 'Relationships', 'Relationship health') },
  { path: 'crm/parts', ...workspacePage('Parts catalog', 'Relationships', 'Managed parts') },
  { path: 'crm/parts/:id', ...workspacePage('Part details', 'Relationships', 'Part specifications') },
  { path: 'crm/relationships', ...workspacePage('Relationships', 'Relationships', 'Business relationships') },
  { path: 'crm/relationships/:id', ...workspacePage('Relationship details', 'Relationships', 'Relationship activity') },
  { path: 'crm/policies', ...workspacePage('Policies', 'Relationships', 'Access policies') },
  { path: 'crm/policies/new', ...workspacePage('New policy', 'Relationships', 'Policy conditions') },
  { path: 'crm/assistant', ...workspacePage('AI assistant', 'Relationships', 'Suggested actions') },
  { path: 'crm/analytics', ...workspacePage('CRM analytics', 'Analytics', 'Customer insights') },
  { path: 'seller/listings', ...workspacePage('Listings', 'Seller console', 'Active listings') },
  { path: 'seller/inventory', ...workspacePage('Inventory', 'Seller console', 'Inventory levels') },
  { path: 'seller/orders', ...workspacePage('Fulfillment', 'Seller console', 'Orders to fulfill') },
  { path: 'seller/shipping', ...workspacePage('Shipping', 'Seller console', 'Shipment tracking') },
  { path: 'seller/billing', ...workspacePage('Billing', 'Seller console', 'Billing activity') },
  { path: 'seller/payouts', ...workspacePage('Payouts', 'Seller console', 'Payout ledger') },
  { path: 'admin', pathMatch: 'full', ...workspacePage('Admin console', 'Administration', 'Platform overview', ['ROLE_ADMIN']) },
  { path: 'admin/disputes', ...workspacePage('Disputes', 'Administration', 'Open disputes', ['ROLE_ADMIN']) },
  { path: 'admin/moderation', ...workspacePage('Moderation', 'Administration', 'Review queue', ['ROLE_ADMIN']) },
  { path: 'admin/platform-settings', ...workspacePage('Platform settings', 'Administration', 'Workspace controls', ['ROLE_ADMIN']) },
  { path: 'admin/users', ...workspacePage('User management', 'Administration', 'Team members', ['ROLE_ADMIN']) },
  { path: 'messages', ...workspacePage('Messages', 'Communication', 'Recent conversations') },
  { path: 'subscriptions', ...workspacePage('Subscriptions', 'Finance', 'Active plans') },
  { path: 'usage-billing', ...workspacePage('Usage billing', 'Finance', 'Metered usage events') },
  { path: 'analytics', ...workspacePage('Analytics', 'Analytics', 'Marketplace performance') },
  { path: 'not-found', ...workspacePage('Page not found', 'System', 'Quick links') },
  { path: '**', redirectTo: 'not-found' }
];
