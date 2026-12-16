// @ts-check
const { test, expect } = require("./support/fixtures");

test.describe("Idioma", () => {
  test("con el navegador en español abre en español", async ({ app }) => {
    await app.goto();
    await expect(app.html).toHaveAttribute("lang", "es");
    await expect(app.tab("Práctica")).toBeVisible();
    await expect(app.langButton("es")).toHaveAttribute("aria-pressed", "true");
    await expect(app.langButton("en")).toHaveAttribute("aria-pressed", "false");
  });

  test.describe("con el navegador en inglés", () => {
    test.use({ locale: "en-US" });
    test("abre en inglés", async ({ app }) => {
      await app.goto();
      await expect(app.html).toHaveAttribute("lang", "en");
      await expect(app.tab("Practice")).toBeVisible();
    });
  });

  test.describe("con un idioma no soportado", () => {
    test.use({ locale: "fr-FR" });
    test("cae en inglés", async ({ app }) => {
      await app.goto();
      await expect(app.html).toHaveAttribute("lang", "en");
    });
  });

  test("cambiar de idioma traduce la página y se recuerda", async ({ app, page }) => {
    await app.goto();
    await app.setLanguage("en");
    await expect(app.tab("Practice")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Build your plan" })).toBeVisible();
    await expect(app.countdown).toHaveText("Pick your exam date");
    await expect(app.langButton("en")).toHaveAttribute("aria-pressed", "true");

    await app.reload();
    await expect(app.html).toHaveAttribute("lang", "en");

    await app.setLanguage("es");
    await expect(page.getByRole("heading", { name: "Arma tu plan" })).toBeVisible();
  });

  test("traduce también atributos (aria-label y placeholder)", async ({ app, kit }) => {
    await app.goto("kit");
    await expect(kit.search).toHaveAttribute("aria-label", "Buscar en la hoja de repaso");
    await app.setLanguage("en");
    await expect(kit.search).toHaveAttribute("aria-label", "Search the cheat sheet");
    await expect(app.themeButton).toHaveAttribute("aria-label", "Switch between light and dark theme");
  });

  test("ningún elemento queda sin texto en ningún idioma", async ({ app, page }) => {
    await app.goto();
    for (const code of /** @type {const} */ (["es", "en"])) {
      await app.setLanguage(code);
      const empty = await page.locator("[data-i18n]").evaluateAll(els =>
        els.filter(el => !el.innerHTML.trim() || el.innerHTML.includes("undefined")).map(el => el.getAttribute("data-i18n")));
      expect(empty, `claves vacías en ${code}`).toEqual([]);
    }
  });
});
