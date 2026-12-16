// @ts-check
const path = require("path");
const base = require("@playwright/test");
const { AppPage } = require("../pages/app-page");
const { PlanPage } = require("../pages/plan-page");
const { KitPage } = require("../pages/kit-page");
const { PracticePage } = require("../pages/practice-page");
const { AuthDialog } = require("../pages/auth-dialog");

const FIREBASE_MOCK = path.join(__dirname, "firebase-mock.js");

/** Lunes 2 de marzo de 2026, 9:00 (hora local del timezoneId de la config). */
const DEFAULT_NOW = "2026-03-02T09:00:00";

/**
 * Fixtures comunes:
 *  - Sin red externa: fuentes, YouTube, etc. se bloquean; Firebase se sustituye por un mock.
 *  - Fecha fija (opción `now`) y Math.random con semilla (opción `seed`): resultados reproducibles.
 *  - Cualquier error de JavaScript en la página hace fallar la prueba.
 *  - Page objects listos para usar: app, plan, kit, practice, auth.
 */
const test = base.test.extend({
  now: [DEFAULT_NOW, { option: true }],
  seed: [12345, { option: true }],
  firebase: ["mock", { option: true }],   /* "mock" | "off" (sin Firebase: la página funciona solo local) */

  context: async ({ context, firebase }, use) => {
    await context.route(/^https?:\/\/(?!localhost[:/])/, route => {
      const url = route.request().url();
      if (url.includes("gstatic.com/firebasejs/")) {
        return firebase === "mock" ? route.fulfill({ path: FIREBASE_MOCK, contentType: "text/javascript" }) : route.abort();
      }
      return route.abort();
    });
    await use(context);
  },

  page: async ({ page, now, seed }, use) => {
    await page.clock.setFixedTime(new Date(now));
    await page.addInitScript(s => {
      /* mulberry32: mismo orden de preguntas en cada corrida */
      let a = s >>> 0;
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, seed);

    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await use(page);
    base.expect(errors, "errores de JavaScript en la página").toEqual([]);
  },

  app: async ({ page }, use) => use(new AppPage(page)),
  plan: async ({ page }, use) => use(new PlanPage(page)),
  kit: async ({ page }, use) => use(new KitPage(page)),
  practice: async ({ page }, use) => use(new PracticePage(page)),
  auth: async ({ page }, use) => use(new AuthDialog(page)),
});

module.exports = { test, expect: base.expect, DEFAULT_NOW };
