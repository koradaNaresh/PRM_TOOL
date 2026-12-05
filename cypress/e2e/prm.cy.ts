describe('PRM core user flows', () => {
  it('signs in and opens the marketplace', () => {
    cy.visit('/login');
    cy.contains('h2', 'Sign in to PRM').should('be.visible');
    cy.get('input[name="password"]').type('demo-only-password');
    cy.get('button[type="submit"]').click();
    cy.url().should('include', '/dashboard');
    cy.contains('h1', 'Good morning, Jordan').should('be.visible');
    cy.get('a[routerLink="/storefront/search"]').first().click();
    cy.url().should('include', '/storefront/search');
    cy.contains('h1', 'Search').should('be.visible');
  });

  it('keeps the workspace usable on a mobile viewport', () => {
    cy.viewport(390, 844);
    cy.visit('/login');
    cy.get('input[name="password"]').type('demo-only-password');
    cy.get('button[type="submit"]').click();
    cy.get('.mobile-menu').should('be.visible').click();
    cy.get('.sidebar.sidebar-open').should('be.visible');
  });
});
