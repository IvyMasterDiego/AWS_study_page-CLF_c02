// @ts-check
const { test, expect } = require("./support/fixtures");

/* Hoy en todas las pruebas: lunes 2 de marzo de 2026 (ver fixtures). */

test.describe("Plan de estudio", () => {
  test.beforeEach(async ({ app }) => { await app.goto(); });

  test("sin fecha: plan completo en orden, sin cuenta regresiva", async ({ app, plan }) => {
    await expect(plan.noDate).toBeChecked();
    await expect(plan.examDate).toBeDisabled();
    await expect(app.countdown).toHaveText("Elige tu fecha de examen");
    await expect(plan.summary).toContainText("Sin fecha de examen");
    await expect(plan.blocks.first()).toContainText("Día 1");
    await expect(plan.progressText).toHaveText("0 / 20");
  });

  test("la fecha mínima del examen es mañana", async ({ plan }) => {
    await expect(plan.examDate).toHaveAttribute("min", "2026-03-03");
  });

  test("poner fecha reparte el plan en días reales y se recuerda", async ({ app, plan }) => {
    await plan.noDate.uncheck();
    await expect(plan.examDate).toBeEnabled();
    await plan.setExamDate("2026-04-01");

    await expect(app.countdown).toContainText("Faltan 30 días");
    await expect(plan.summary).toContainText("Examen:");
    await expect(plan.noDate).not.toBeChecked();
    await expect(plan.root.locator(".dayhdr .badge", { hasText: "Hoy" })).toBeVisible();
    await expect(plan.progressText).toHaveText("0 / 20");

    await app.reload();
    await expect(plan.examDate).toHaveValue("2026-04-01");
    await expect(app.countdown).toContainText("Faltan 30 días");
  });

  test("cuenta regresiva para mañana", async ({ app, plan }) => {
    await plan.noDate.uncheck();
    await plan.setExamDate("2026-03-03");
    await expect(app.countdown).toHaveText("Mañana es el examen · ¡descansa!");
  });

  test("volver a 'Aún no tengo fecha' borra la fecha", async ({ app, plan }) => {
    await plan.noDate.uncheck();
    await plan.setExamDate("2026-04-01");
    await plan.noDate.check();
    await expect(plan.examDate).toHaveValue("");
    await expect(plan.examDate).toBeDisabled();
    await expect(app.countdown).toHaveText("Elige tu fecha de examen");
  });

  test("con poco tiempo avisa que el plan está ajustado", async ({ plan }) => {
    await plan.noDate.uncheck();
    await plan.setExamDate("2026-03-05");
    await expect(plan.warning).toBeVisible();
    await expect(plan.warning).toContainText(/Plan muy ajustado|quitados/);
  });

  test("sin días de estudio antes del examen lo explica", async ({ plan }) => {
    await plan.dayButton("Lunes").click();
    await plan.noDate.uncheck();
    await plan.setExamDate("2026-03-03");
    await expect(plan.summary).toHaveText(/no queda ningún día de estudio/);
  });

  test("los días bloqueados aparecen como descanso y no se pueden bloquear los 7", async ({ plan }) => {
    await plan.dayButton("Lunes").click();
    await expect(plan.dayButton("Lunes")).toHaveAttribute("aria-pressed", "true");
    await expect(plan.weekRows.first()).toContainText("Descanso");

    for (const d of ["Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]) await plan.dayButton(d).click();
    await expect(plan.root.locator('.dbtn[aria-pressed="true"]')).toHaveCount(6);
    await expect(plan.dayButton("Domingo")).toHaveAttribute("aria-pressed", "false");

    await plan.dayButton("Lunes").click();
    await expect(plan.dayButton("Lunes")).toHaveAttribute("aria-pressed", "false");
  });

  test("el tiempo por día cambia el total semanal", async ({ plan }) => {
    await expect(plan.weekLead).toContainText("13 h 30");   /* 5 × 1 h 30 + 2 × 3 h */
    await plan.minWeek.selectOption("60");
    await expect(plan.weekLead).toContainText("11 h");
    await plan.minWeekend.selectOption("30");
    await expect(plan.weekLead).toContainText("6 h");
    await expect(plan.weekRows.nth(5)).toContainText("30 min");
  });

  test("marcar un tema suma al avance y se recuerda", async ({ app, plan }) => {
    const first = plan.topicCheckboxes().first();
    await first.check();
    await expect(plan.progressText).toHaveText("1 / 20");
    await expect(plan.progressBar).toHaveAttribute("style", /width: 5%/);

    await app.reload();
    await expect(plan.topicCheckboxes().first()).toBeChecked();
    await expect(plan.progressText).toHaveText("1 / 20");
  });

  test("avisa de temas atrasados y permite recalcular desde hoy", async ({ app, plan, page }) => {
    await plan.noDate.uncheck();
    await plan.setExamDate("2026-04-01");
    await plan.topicCheckboxes().first().check();

    await page.clock.setFixedTime(new Date("2026-03-12T09:00:00"));
    await app.reload();
    await expect(plan.lateNote).toBeVisible();
    await expect(plan.lateNote).toContainText(/Tienes \d+ temas? atrasados?/);

    await plan.recalc.click();
    await expect(plan.lateNote).toBeHidden();
    /* El tema ya hecho pasa a "Temas completados" y el avance se mantiene */
    await expect(plan.root.getByText("Temas completados")).toBeVisible();
    await expect(plan.progressText).toHaveText("1 / 20");
  });

  test("la explicación de un tema lleva a practicar su módulo", async ({ app, plan, practice }) => {
    const topic = plan.blocks.first().locator("ul.tasks > li:not(.dayhdr)").first();
    await topic.getByText("Ver explicación y enlaces").click();
    await topic.getByRole("button", { name: "Practicar las preguntas del módulo 1" }).click();

    await expect(app.panel("practica")).toBeVisible();
    await expect(practice.moduleSelect).toHaveValue("1");
    await expect(practice.moduleTag).toContainText("Módulo 1");
  });
});
