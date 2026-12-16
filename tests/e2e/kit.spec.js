// @ts-check
const { test, expect } = require("./support/fixtures");

test.describe("Kit de repaso", () => {
  test.beforeEach(async ({ app }) => { await app.goto("kit"); });

  test("muestra toda la hoja de repaso, los pares y el glosario", async ({ kit }) => {
    await expect(kit.results).toHaveCount(42);
    await expect(kit.pairs).toHaveCount(8);
    await expect(kit.glossary).toHaveCount(23);
  });

  test("el buscador filtra por servicio o descripción", async ({ kit }) => {
    await kit.search.fill("Lambda");
    await expect(kit.results.first()).toContainText("AWS Lambda");
    const n = await kit.results.count();
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(42);
    for (const row of await kit.results.all()) await expect(row).toContainText(/lambda/i);
  });

  test("el buscador ignora acentos y mayúsculas", async ({ kit }) => {
    await kit.search.fill("CODIGO");
    await expect(kit.results.filter({ hasText: "código" }).first()).toBeVisible();
  });

  test("sin resultados lo dice y no interpreta HTML", async ({ kit }) => {
    await kit.search.fill("<b>zzz</b>");
    await expect(kit.results).toHaveCount(0);
    await expect(kit.empty).toHaveText('Nada coincide con "<b>zzz</b>". Prueba con otra palabra.');
    await expect(kit.empty.locator("b")).toHaveCount(0);
  });

  test("borrar la búsqueda vuelve a mostrar todo", async ({ kit }) => {
    await kit.search.fill("Lambda");
    await kit.search.fill("");
    await expect(kit.results).toHaveCount(42);
  });

  test("al cambiar de idioma mantiene la búsqueda y traduce los resultados", async ({ app, kit }) => {
    await kit.search.fill("Lambda");
    await app.setLanguage("en");
    await expect(kit.search).toHaveValue("Lambda");
    await expect(kit.results.first()).toContainText("AWS Lambda");
    await expect(kit.pairs).toHaveCount(8);
  });
});
