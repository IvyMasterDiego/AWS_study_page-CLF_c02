// @ts-check
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..", "..");

/**
 * Carga los scripts de la página en un contexto aislado de Node (sin navegador),
 * igual que en index.html, para probar la lógica pura.
 * @param {"es"|"en"} lang
 */
function loadApp(lang = "es") {
  const ctx = /** @type {any} */ ({});
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ["js/lang/es.js", "js/lang/en.js", "js/data.js", "js/planner.js"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
  }
  /* Las const de nivel superior no quedan en el contexto: se exponen aquí. */
  vm.runInContext(`var lang = ${JSON.stringify(lang)}; this.TOPIC_META = TOPIC_META;`, ctx);
  return ctx;
}

module.exports = { loadApp, ROOT };
