// @ts-check

/** Pestaña Kit: buscador, pares que se confunden y glosario. */
class KitPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.root = page.locator("#kit");
    this.search = page.getByRole("searchbox");
    this.results = page.locator("#svcList .row");
    this.empty = page.locator("#svcList .empty");
    this.pairs = page.locator("#pairs tr");
    this.glossary = page.locator("#gloss tr");
  }
}

module.exports = { KitPage };
