// @ts-check
const { expect } = require("@playwright/test");

/** Partes comunes de la página: cabecera, pestañas, idioma y tema. */
class AppPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.html = page.locator("html");
    this.heading = page.getByRole("heading", { level: 1, name: "Cloud Practitioner" });
    this.countdown = page.locator("#countdown");
    this.langGroup = page.locator("#langSw");
    this.themeButton = page.locator("#themeBtn");
    this.authButton = page.locator("#authBtn");
  }

  /** Abre la página y espera a que los textos estén aplicados. */
  async goto(hash = "") {
    await this.page.goto("/" + (hash ? "#" + hash : ""));
    await expect(this.heading).toBeVisible();
    await expect(this.page.getByRole("tablist")).not.toBeEmpty();
  }

  async reload() {
    await this.page.reload();
    await expect(this.heading).toBeVisible();
  }

  /** @param {"Plan"|"Kit"|"Práctica"|"Practice"} name */
  tab(name) { return this.page.getByRole("tab", { name, exact: true }); }

  /** @param {"plan"|"kit"|"practica"} id */
  panel(id) { return this.page.locator(`#${id}[role="tabpanel"]`); }

  /** @param {"es"|"en"} code */
  langButton(code) { return this.langGroup.getByRole("button", { name: code.toUpperCase(), exact: true }); }

  /** @param {"es"|"en"} code */
  async setLanguage(code) {
    await this.langButton(code).click();
    await expect(this.html).toHaveAttribute("lang", code);
  }

  async toggleTheme() { await this.themeButton.click(); }

  /** Lee un valor guardado en localStorage (JSON). */
  async stored(key) {
    return this.page.evaluate(k => JSON.parse(localStorage.getItem(k) || "null"), key);
  }
}

module.exports = { AppPage };
