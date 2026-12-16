// @ts-check
const AxeBuilder = require("@axe-core/playwright").default;
const { test, expect } = require("./support/fixtures");

/* Accesibilidad automática (WCAG 2.1 A/AA) con axe-core en cada pestaña, en claro y oscuro. */

const TABS = /** @type {const} */ ([["Plan", "plan"], ["Kit", "kit"], ["Práctica", "practica"]]);
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** Revisa WCAG 2.1 A/AA, contraste de color incluido. Los videos de YouTube (iframe) quedan fuera. */
/** @param {import('@playwright/test').Page} page */
const axe = page => new AxeBuilder({ page }).withTags(TAGS).exclude("iframe");
const summary = results => results.violations.map(v => `${v.id}: ${v.help} (${v.nodes.length})`);

for (const scheme of /** @type {const} */ (["light", "dark"])) {
  test.describe(`Accesibilidad · tema ${scheme}`, () => {
    test.use({ colorScheme: scheme });

    for (const [name, id] of TABS) {
      test(`pestaña ${name} sin violaciones`, async ({ app, page }) => {
        await app.goto(id);
        await expect(app.panel(id)).toBeVisible();
        expect(summary(await axe(page).analyze())).toEqual([]);
      });
    }

    test("resultado de práctica sin violaciones", async ({ app, practice, page }) => {
      await app.goto("practica");
      await practice.answerAll(mod => mod % 3 !== 0);
      await practice.missed.first().locator("summary").click();
      expect(summary(await axe(page).include("#quiz").analyze())).toEqual([]);
    });

    test("diálogo de cuenta sin violaciones", async ({ app, auth, page }) => {
      await app.goto();
      await auth.open();
      expect(summary(await axe(page).include("#authDlg").analyze())).toEqual([]);
    });
  });
}

test("se puede navegar las pestañas con el teclado", async ({ app, page }) => {
  await app.goto();
  await app.tab("Kit").focus();
  await page.keyboard.press("Enter");
  await expect(app.panel("kit")).toBeVisible();
});
