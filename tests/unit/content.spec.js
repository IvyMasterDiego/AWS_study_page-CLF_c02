// @ts-check
const { test, expect } = require("@playwright/test");
const { execFileSync } = require("child_process");
const { loadApp, ROOT } = require("./load-app");

const { LANG, TOPIC_META } = loadApp();
const PER_MOD = 5;   /* igual que en js/app.js */
const MODULES = LANG.es.ui.mods.length;

test("tools/check-lang.js: es y en tienen las mismas claves", () => {
  const out = execFileSync(process.execPath, ["tools/check-lang.js"], { cwd: ROOT, encoding: "utf8" });
  expect(out).toContain("OK");
});

for (const code of ["es", "en"]) {
  test.describe(`banco de preguntas (${code})`, () => {
    const Q = LANG[code].q;

    test(`cada módulo tiene al menos ${PER_MOD} preguntas`, () => {
      for (let m = 1; m <= MODULES; m++) {
        expect(Q.filter(q => q[4] === m).length, `módulo ${m}`).toBeGreaterThanOrEqual(PER_MOD);
      }
    });

    test("cada pregunta es válida: opciones, respuesta y explicación", () => {
      Q.forEach((q, i) => {
        const [text, opts, correct, explain, mod] = q;
        const right = [].concat(correct);
        expect(text, `q[${i}]`).toBeTruthy();
        expect(opts.length, `q[${i}] opciones`).toBeGreaterThanOrEqual(4);
        expect(new Set(opts).size, `q[${i}] opciones repetidas`).toBe(opts.length);
        expect(right.every(j => Number.isInteger(j) && j >= 0 && j < opts.length), `q[${i}] respuesta`).toBe(true);
        expect(new Set(right).size, `q[${i}] respuesta repetida`).toBe(right.length);
        expect(explain[0], `q[${i}] explicación`).toBeTruthy();
        expect(explain[2], `q[${i}] pista`).toBeTruthy();
        expect(mod >= 1 && mod <= MODULES, `q[${i}] módulo`).toBe(true);
      });
    });

    test("no hay enunciados repetidos", () => {
      const texts = Q.map(q => q[0]);
      expect(texts.filter((t, i) => texts.indexOf(t) !== i)).toEqual([]);
    });

    test("cada tema del plan tiene texto", () => {
      for (const k of Object.keys(TOPIC_META)) expect(LANG[code].topics[k], k).toBeTruthy();
    });
  });
}
