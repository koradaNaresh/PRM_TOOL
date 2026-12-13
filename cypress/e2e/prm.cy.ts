describe('PRM core user flows', () => {
  it('signs in and opens the marketplace', () => {
    cy.visit('/login');
    cy.contains('h2', 'Sign in to PRM').should('be.visible');
    cy.get('.demo-account').first().click();
    cy.get('button[type="submit"]').click();
    cy.contains('h1', 'Good morning, Jordan').should('be.visible');
    cy.url().should('include', '/dashboard');
    cy.get('a[routerLink="/storefront/search"]').first().click();
    cy.url().should('include', '/storefront/search');
    cy.contains('h1', 'Search').should('be.visible');
  });

  it('opens the walkthrough marketplace, billing, lifecycle, and profile templates', () => {
    cy.visit('/login');
    cy.get('.demo-account').first().click();
    cy.get('button[type="submit"]').click();
    cy.contains('h1', 'Good morning').should('be.visible');

    cy.visit('/profile');
    cy.get('.template-choice').eq(1).click();
    cy.get('html').should('have.attr', 'data-template', 'marketplace');

    const routes = ['/onboarding', '/storefront', '/storefront/search', '/storefront/bom', '/storefront/compare', '/rfq/create', '/rfq/quotes', '/cart', '/checkout', '/orders/PRM-1042', '/orders/disputes', '/invoices/INV-2208', '/subscriptions', '/usage-billing', '/marketplace/split-payout'];
    routes.forEach(route => {
      cy.visit(route);
      cy.get('main.page-host').should('be.visible');
    });

    cy.visit('/profile');
    cy.get('.template-choice').eq(0).click();
    cy.get('html').should('have.attr', 'data-template', 'crm');
  });

  it('keeps the workspace usable on a mobile viewport', () => {
    cy.viewport(390, 844);
    cy.visit('/login');
    cy.get('.demo-account').first().click();
    cy.get('button[type="submit"]').click();
    cy.contains('h1', 'Good morning, Jordan').should('be.visible');
    cy.get('.mobile-menu').should('be.visible').click();
    cy.get('.sidebar.sidebar-open').should('be.visible');
  });

  it('uses the shared table for filtering, pinned columns, and master-detail', () => {
    cy.visit('/login');
    cy.get('.demo-account').first().click();
    cy.get('button[type="submit"]').click();
    cy.contains('h1', 'Good morning, Jordan').should('be.visible');
    cy.contains('a.nav-link', 'Parts').click();
    cy.contains('.prm-data-grid .ag-row', 'Industrial pressure sensor').should('be.visible');
    cy.get('.grid-search input').type('pressure sensor');
    cy.get('.prm-data-grid .ag-row').should('contain.text', 'Industrial pressure sensor');
    cy.get('.prm-data-grid .ag-row').contains('Industrial pressure sensor').click();
    cy.get('.master-detail-panel').should('contain.text', 'Bosch Rexroth');
    cy.contains('button.grid-tool', 'Columns').click();
    cy.get('[aria-label="Show, hide, or freeze columns"]').should('be.visible');
    cy.get('button[aria-label="Freeze Managed part"]').click();
    cy.get('button[aria-label="Row grouping requires AG Grid Enterprise"]').click();
    cy.get('.grid-notice').should('contain.text', 'requires an AG Grid Enterprise license');
  });

  it('limits supplier navigation and blocks admin routes', () => {
    cy.visit('/login');
    cy.get('.demo-account').eq(1).click();
    cy.get('button[type="submit"]').click();
    cy.contains('h1', 'Good morning, Alex').should('be.visible');
    cy.contains('a.nav-link', 'Listings').should('be.visible');
    cy.contains('a.nav-link', 'Admin console').should('not.exist');
    cy.visit('/admin/disputes');
    cy.url().should('include', '/not-found');
    cy.url().should('include', 'access=denied');
  });

  it('limits buyer navigation to buyer-appropriate commerce routes', () => {
    cy.visit('/login');
    cy.get('.demo-account').eq(2).click();
    cy.get('button[type="submit"]').click();
    cy.contains('h1', 'Good morning, Taylor').should('be.visible');
    cy.contains('a.nav-link', 'Admin console').should('not.exist');
    cy.contains('a.nav-link', 'Listings').should('not.exist');
    cy.window().then(browser => {
      expect(browser.localStorage.getItem('prm-access-token')).to.not.equal(null);
      expect(JSON.parse(browser.localStorage.getItem('prm-user') ?? '{}').role).to.equal('ROLE_BUYER');
    });
    cy.visit('/cart');
    cy.contains('h1', 'Your cart').should('be.visible');
  });

  it('opens profile preferences and persists complete appearance presets', () => {
    cy.visit('/login');
    cy.get('.demo-account').first().click();
    cy.get('button[type="submit"]').click();
    cy.url().should('include', '/dashboard');
    cy.get('button.top-user').should('be.visible').click();
    cy.contains('a.profile-menu-item', 'Profile & appearance').click();
    cy.contains('h1', 'Personalize your workspace').should('be.visible');
    cy.contains('button.choice-card', 'Midnight').click();
    cy.contains('button.choice-card', 'Enterprise blue').click();
    cy.contains('button.choice-card', 'Tahoma').click();
    cy.contains('button.choice-card', 'Compact').click();
    cy.contains('button.choice-card', 'Minimal').click();
    cy.contains('button.choice-card', 'RTL').click();
    cy.window().then(browser => {
      expect(browser.document.documentElement.getAttribute('data-theme')).to.equal('midnight');
      expect(browser.document.documentElement.getAttribute('data-accent')).to.equal('enterprise-blue');
      expect(browser.document.documentElement.getAttribute('data-font')).to.equal('tahoma');
      expect(browser.document.documentElement.getAttribute('data-density')).to.equal('compact');
      expect(browser.document.documentElement.getAttribute('data-template')).to.equal('minimal');
      expect(browser.document.documentElement.getAttribute('dir')).to.equal('rtl');
    });
    cy.reload();
    cy.window().then(browser => {
      expect(browser.document.documentElement.getAttribute('data-theme')).to.equal('midnight');
      expect(browser.document.documentElement.getAttribute('dir')).to.equal('rtl');
    });
  });

  it('limits engineer navigation while preserving CRM and sourcing access', () => {
    cy.visit('/login');
    cy.contains('.demo-account', 'Design engineer / maker').click();
    cy.get('input[name="username"]').should('have.value', 'engineer@prm.demo');
    cy.get('input[name="password"]').should('have.value', 'PRMEngineer!2026');
    cy.get('button[type="submit"]').click();
    cy.contains('h1', 'Good morning, Mia').should('be.visible');
    cy.contains('a.nav-link', 'Policies').should('be.visible');
    cy.contains('a.nav-link', 'Listings').should('not.exist');
    cy.contains('a.nav-link', 'Relationships').should('be.visible');
  });
});
