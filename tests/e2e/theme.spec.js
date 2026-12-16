// @ts-check
const { test, expect } = require("./support/fixtures");

test.describe("Tema claro / oscuro", () => {
  test.describe("sistema en claro", () => {
    test.use({ colorScheme: "light" });
    test("usa el tema claro por defecto", async ({ app }) => {
      await app.goto();
      await expect(app.html).toHaveAttribute("data-theme", "light");
      await expect(app.themeButton).toContainText("Oscuro");
    });
  });

  test.describe("sistema en oscuro", () => {
    test.use({ colorScheme: "dark" });
    test("usa el tema oscuro por defecto", async ({ app }) => {
      await app.goto();
      await expect(app.html).toHaveAttribute("data-theme", "dark");
      await expect(app.themeButton).toContainText("Claro");
    });
  });

  test("el botón cambia el tema, cambia los colores y se recuerda", async ({ app, page }) => {
    await app.goto();
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const before = await bg();

    await app.toggleTheme();
    await expect(app.html).toHaveAttribute("data-theme", "dark");
    expect(await bg()).not.toBe(before);

    await app.reload();
    await expect(app.html).toHaveAttribute("data-theme", "dark");

    await app.toggleTheme();
    await expect(app.html).toHaveAttribute("data-theme", "light");
  });
});
