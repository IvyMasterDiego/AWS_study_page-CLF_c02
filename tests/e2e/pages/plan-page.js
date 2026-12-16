// @ts-check

/** Pestaña Plan: configuración por fecha, bloques de estudio y avance. */
class PlanPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.root = page.locator("#plan");
    this.examDate = page.locator("#examDate");
    this.noDate = page.locator("#noDate");
    this.minWeek = page.locator("#minWeek");
    this.minWeekend = page.locator("#minWeekend");
    this.summary = page.locator("#planSummary");
    this.warning = page.locator("#planWarn");
    this.lateNote = page.locator("#planLate");
    this.recalc = page.locator("#recalc");
    this.progressText = page.locator("#ptotal");
    this.progressBar = page.locator("#pbar");
    this.blocks = page.locator("#blocks > details.block");
    this.weekRows = page.locator("#weekRows tr");
    this.weekLead = page.locator("#weekLead");
  }

  /** Botón de un día de la semana por su nombre completo (title), ej. "Lunes". */
  dayButton(fullName) { return this.root.locator(`.dbtn[title="${fullName}"]`); }

  /** @param {string} iso fecha AAAA-MM-DD */
  async setExamDate(iso) {
    await this.examDate.fill(iso);
    await this.examDate.dispatchEvent("change");
  }

  openBlock(i) { return this.blocks.nth(i).locator("summary").click(); }
  topicCheckboxes() { return this.blocks.locator('ul.tasks input[type="checkbox"]'); }
  lateBadges() { return this.root.locator(".badge.late:visible"); }
}

module.exports = { PlanPage };
