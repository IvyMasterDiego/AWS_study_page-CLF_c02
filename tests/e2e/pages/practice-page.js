// @ts-check
const { expect } = require("@playwright/test");

/** Pestaña Práctica: rondas de preguntas, corrección y resultado final. */
class PracticePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.root = page.locator("#practica");
    this.moduleSelect = page.locator("#qMod");
    this.restart = page.locator("#qRestart");
    this.session = page.locator("#qSession");
    this.quiz = page.locator("#quiz");
    this.counter = this.quiz.locator(".qhead span").first();
    this.hits = this.quiz.locator(".qhead span").last();
    this.moduleTag = this.quiz.locator(".qtag");
    this.questionText = this.quiz.locator(".qtext");
    this.options = this.quiz.locator(".opt");
    this.multiHint = this.quiz.locator(".qhint");
    this.checkButton = this.quiz.locator("#check");
    this.nextButton = this.quiz.locator("#next");
    this.explanation = this.quiz.locator(".explain");

    /* Pantalla de resultado */
    this.score = this.quiz.locator(".score");
    this.grade = this.quiz.locator(".grade");
    this.gradeNumber = this.grade.locator(".gnum");
    this.gradeStatus = this.grade.locator(".gstat");
    this.percent = this.quiz.locator(".qpct");
    this.moduleRows = this.quiz.locator("ul.mres > li");
    this.missed = this.quiz.locator("details.missq");
  }

  /** @param {number} m 0 = todos los módulos */
  async selectModule(m) { await this.moduleSelect.selectOption(String(m)); }

  /** Número de módulo de la pregunta en pantalla (de la etiqueta "Módulo N · …"). */
  async currentModule() {
    const tag = (await this.moduleTag.textContent()) || "";
    return Number(/\d+/.exec(tag)?.[0]);
  }

  /** Índices originales (data-i) de las opciones correctas, leídos del banco de preguntas del idioma actual. */
  async correctIndices() {
    return this.page.evaluate(() => {
      const shown = document.querySelector("#quiz .qtext")?.textContent;
      // @ts-ignore: LANG es global en la página
      const bank = window.LANG[document.documentElement.lang].q;
      const tmp = document.createElement("div");
      const q = bank.find(x => { tmp.innerHTML = x[0]; return tmp.textContent === shown; });
      if (!q) throw new Error("Pregunta no encontrada en el banco: " + shown);
      return [].concat(q[2]);
    });
  }

  option(i) { return this.quiz.locator(`.opt[data-i="${i}"]`); }

  /** Responde la pregunta actual bien o mal (en las de varias respuestas, elige tantas como pide). */
  async answer(correct) {
    const right = await this.correctIndices();
    const total = await this.options.count();
    const wrong = [...Array(total).keys()].filter(i => !right.includes(i));
    const pick = correct ? right : wrong.slice(0, right.length);
    for (const i of pick) await this.option(i).click();
    if (right.length > 1) await this.checkButton.click();
    await expect(this.nextButton).toBeVisible();
  }

  async next() { await this.nextButton.click(); }

  /**
   * Responde todas las preguntas que quedan en la ronda.
   * @param {(mod: number, nthOfModule: number) => boolean} shouldBeRight decide por módulo y por cuántas van de ese módulo
   */
  async answerAll(shouldBeRight = () => true) {
    const seen = {};
    while (!(await this.score.isVisible())) {
      const mod = await this.currentModule();
      seen[mod] = (seen[mod] || 0) + 1;
      await this.answer(shouldBeRight(mod, seen[mod]));
      await this.next();
    }
    await expect(this.score).toBeVisible();
  }

  /** Fila del resultado por módulo. */
  moduleRow(m) { return this.moduleRows.filter({ hasText: new RegExp(`(Módulo|Module) ${m} ·`) }); }
}

module.exports = { PracticePage };
