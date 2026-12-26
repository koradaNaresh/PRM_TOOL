import { canWriteMarketplaceResource } from './marketplace.authorization';

describe('marketplace write permissions', () => {
  it('allows engineers to maintain parts but not supplier inventory', () => {
    expect(canWriteMarketplaceResource('parts', 'ROLE_ENGINEER')).toBe(true);
    expect(canWriteMarketplaceResource('suppliers', 'ROLE_ENGINEER')).toBe(false);
    expect(canWriteMarketplaceResource('inventory', 'ROLE_ENGINEER')).toBe(false);
  });

  it('allows buyers to create RFQs but not edit supplier catalogs', () => {
    expect(canWriteMarketplaceResource('rfqs', 'ROLE_BUYER')).toBe(true);
    expect(canWriteMarketplaceResource('parts', 'ROLE_BUYER')).toBe(false);
    expect(canWriteMarketplaceResource('suppliers', 'ROLE_BUYER')).toBe(false);
  });
});
