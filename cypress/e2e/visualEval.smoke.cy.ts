
describe('visual eval smoke', () => {
  const aiRoute = Cypress.expose('VISUAL_EVAL_ROUTE') || 'shift';

  beforeEach(() => {
    cy.viewport(1280, 900);
    cy.intercept('GET', '**/api/items*', {
      fixture: 'featured-items.stub.json',
    }).as('get-items');
  });

  it('passes when the baseline page is identical', () => {
    cy.visit('/baseline');
    cy.wait('@get-items');

    cy.getByCy('featured-items-panel').should('be.visible');
    cy.getByCy('item-stubbed-floor-lamp').should('be.visible');

    cy.visualTest('baseline-page-identical');
  });

  it('uses the AI fallback for the intentional shift diff', () => {
    cy.visit(aiRoute);
    cy.wait('@get-items');

    cy.getByCy('featured-items-panel').should('be.visible');
    cy.getByCy('item-stubbed-floor-lamp').should('be.visible');

    cy.visualTest('baseline-page-ai-fallback');
  });

  it('fails when the AI sees an obvious bug', () => {
    const generating = Cypress.expose('GENERATE_BASELINE') === 'TRUE';

    cy.visit('/baseline');
    cy.wait('@get-items');
    cy.getByCy('item-stubbed-floor-lamp').should('be.visible');

    if (!generating) {
      // The bug: content disappears, but the page size stays the same
      cy.getByCy('featured-items-panel').invoke('css', 'visibility', 'hidden');

      // Registered here so that failures while loading the page still fail the test
      cy.then(() => {
        cy.on('fail', (err) => {
          const rejectedByAI =
            err.name === 'AssertionError' &&
            !/\[cypress-visual-eval\]|AI fallback/.test(err.message);

          if (!rejectedByAI) throw err;
          return false; // expected failure, so the test passes
        });
      });
    }

    cy.visualTest('baseline-page-obvious-bug', { capture: 'viewport' });

    if (!generating) {
      cy.then(() => {
        throw new Error('Expected visualTest to fail, but it passed');
      });
    }
  });
});
