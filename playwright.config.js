// @ts-check
const { defineConfig, devices } = require("@playwright/test");

const PORT = 4173;
const CI = !!process.env.CI;

/**
 * Pruebas de la guía CLF-C02.
 *  - tests/unit: lógica pura (planner, banco de preguntas), sin navegador.
 *  - tests/e2e:  la página completa en Chromium, Firefox, WebKit y móviles.
 * Ver https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  forbidOnly: CI,
  retries: CI ? 2 : 0,
  workers: CI ? 2 : undefined,
  fullyParallel: true,
  reporter: CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  expect: { timeout: 5_000 },

  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "es-ES",
    timezoneId: "America/Mexico_City",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    { name: "unit", testDir: "tests/unit" },
    { name: "chromium", testDir: "tests/e2e", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", testDir: "tests/e2e", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", testDir: "tests/e2e", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chrome", testDir: "tests/e2e", use: { ...devices["Pixel 7"] } },
    { name: "mobile-safari", testDir: "tests/e2e", use: { ...devices["iPhone 14"] } },
  ],

  /* Sirve la carpeta tal cual, igual que GitHub Pages (servidor Node sin dependencias:
     python -m http.server corta conexiones con muchas pruebas en paralelo). */
  webServer: {
    command: `node tests/server.js ${PORT}`,
    url: `http://localhost:${PORT}/index.html`,
    reuseExistingServer: !CI,
    timeout: 30_000,
  },
});
