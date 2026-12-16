// @ts-check
const { test, expect } = require("./support/fixtures");

test.describe("Navegación por pestañas", () => {
  test("abre en Plan con título y cabecera", async ({ app, page }) => {
    await app.goto();
    await expect(page).toHaveTitle("Cloud Practitioner CLF-C02");
    await expect(app.tab("Plan")).toHaveAttribute("aria-selected", "true");
    await expect(app.panel("plan")).toBeVisible();
    await expect(app.panel("kit")).toBeHidden();
    await expect(app.panel("practica")).toBeHidden();
    await expect(page.getByText("65 preguntas · 90 min")).toBeVisible();
  });

  test("cada pestaña muestra solo su panel", async ({ app }) => {
    await app.goto();
    for (const [name, id] of /** @type {const} */ ([["Kit", "kit"], ["Práctica", "practica"], ["Plan", "plan"]])) {
      await app.tab(name).click();
      await expect(app.tab(name)).toHaveAttribute("aria-selected", "true");
      await expect(app.panel(id)).toBeVisible();
      for (const other of ["plan", "kit", "practica"].filter(x => x !== id)) {
        await expect(app.panel(/** @type {any} */ (other))).toBeHidden();
      }
    }
  });

  test("recuerda la última pestaña al recargar", async ({ app }) => {
    await app.goto();
    await app.tab("Kit").click();
    await app.reload();
    await expect(app.tab("Kit")).toHaveAttribute("aria-selected", "true");
    await expect(app.panel("kit")).toBeVisible();
  });

  test("el hash de la URL abre la pestaña indicada", async ({ app }) => {
    await app.goto("practica");
    await expect(app.panel("practica")).toBeVisible();
  });

  test("un hash desconocido cae en Plan", async ({ app }) => {
    await app.goto("no-existe");
    await expect(app.panel("plan")).toBeVisible();
  });

  test("ninguna pestaña desborda el ancho de la pantalla", async ({ app, page }) => {
    await app.goto();
    for (const name of /** @type {const} */ (["Plan", "Kit", "Práctica"])) {
      await app.tab(name).click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde horizontal en ${name}`).toBeLessThanOrEqual(1);
    }
  });
});
