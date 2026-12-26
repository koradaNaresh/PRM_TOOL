import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import type { MarketplaceResource } from './marketplace.service';

const WRITE_ROLES: Record<MarketplaceResource, readonly AuthenticatedUser['role'][]> = {
  parts: ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_ENGINEER'],
  suppliers: ['ROLE_ADMIN', 'ROLE_SUPPLIER'],
  inventory: ['ROLE_ADMIN', 'ROLE_SUPPLIER'],
  rfqs: ['ROLE_ADMIN', 'ROLE_SUPPLIER', 'ROLE_BUYER', 'ROLE_ENGINEER'],
};

export function canWriteMarketplaceResource(
  resource: MarketplaceResource,
  role: AuthenticatedUser['role'],
): boolean {
  return WRITE_ROLES[resource].includes(role);
}
