// @ts-check

/** Diálogo de cuenta (Firebase, sustituido por el mock en las pruebas). */
class AuthDialog {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.openButton = page.locator("#authBtn");
    this.dialog = page.locator("#authDlg");
    this.user = page.locator("#authUser");
    this.pass = page.locator("#authPass");
    this.enter = page.locator("#authEnter");
    this.create = page.locator("#authCreate");
    this.close = page.locator("#authClose");
    this.logout = page.locator("#authLogout");
    this.who = page.locator("#authWho");
    this.message = page.locator("#authMsg");
  }

  async open() { await this.openButton.click(); }

  /** @param {"enter"|"create"} how */
  async submit(user, pass, how = "enter") {
    await this.user.fill(user);
    await this.pass.fill(pass);
    await (how === "create" ? this.create : this.enter).click();
  }

  /** Estado interno del mock de Firebase (cuentas, documentos, llamadas). */
  async mockState() {
    return this.page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock") || "{}"));
  }
}

module.exports = { AuthDialog };
