// @ts-check
const { test, expect } = require("./support/fixtures");

test.describe("Práctica: preguntas", () => {
  test.beforeEach(async ({ app }) => { await app.goto("practica"); });

  test("por defecto una ronda de todos los módulos", async ({ practice }) => {
    await expect(practice.moduleSelect).toHaveValue("0");
    await expect(practice.moduleSelect.locator("option")).toHaveCount(14);
    await expect(practice.session).toHaveText(/65 preguntas al azar de un banco de 130/);
    await expect(practice.counter).toHaveText("Pregunta 1 de 65");
    await expect(practice.hits).toHaveText("Aciertos: 0");
  });

  test("respuesta correcta: lo marca, explica y suma el acierto", async ({ practice }) => {
    await practice.answer(true);
    await expect(practice.explanation).toHaveClass(/ok/);
    await expect(practice.explanation).toContainText("Correcto.");
    await expect(practice.explanation).toContainText("Pista para el examen:");
    await expect(practice.quiz.locator(".opt.right").first()).toBeVisible();
    await expect(practice.quiz.locator(".opt.wrong")).toHaveCount(0);
    await expect(practice.options.first()).toBeDisabled();
    await expect(practice.hits).toHaveText("Aciertos: 1");
  });

  test("respuesta incorrecta: muestra la correcta y por qué falló", async ({ practice }) => {
    await practice.answer(false);
    await expect(practice.explanation).toHaveClass(/bad/);
    await expect(practice.explanation).toContainText("No es esa.");
    await expect(practice.explanation).toContainText(/La correcta es|Las correctas son/);
    await expect(practice.explanation).toContainText(/Tu respuesta|Tus respuestas incorrectas/);
    await expect(practice.quiz.locator(".opt.wrong").first()).toBeVisible();
    await expect(practice.hits).toHaveText("Aciertos: 0");
  });

  test("preguntas de varias respuestas: Comprobar se activa con las justas", async ({ practice }) => {
    /* Avanza hasta la primera pregunta de varias respuestas */
    while (!(await practice.multiHint.isVisible())) { await practice.answer(true); await practice.next(); }
    const right = await practice.correctIndices();
    await expect(practice.multiHint).toHaveText(`Elige ${right.length} opciones y pulsa Comprobar.`);
    await expect(practice.checkButton).toBeDisabled();

    await practice.option(right[0]).click();
    await expect(practice.option(right[0])).toHaveAttribute("aria-pressed", "true");
    await expect(practice.checkButton).toBeDisabled();
    await practice.option(right[0]).click();   /* quitar la selección */
    await expect(practice.option(right[0])).toHaveAttribute("aria-pressed", "false");

    for (const i of right) await practice.option(i).click();
    await expect(practice.checkButton).toBeEnabled();
    await practice.checkButton.click();
    await expect(practice.explanation).toContainText("Correcto.");
    await expect(practice.checkButton).toBeHidden();
  });

  test("las opciones salen mezcladas pero la letra sigue a la opción", async ({ practice }) => {
    const labels = await practice.options.allTextContents();
    labels.forEach((l, i) => expect(l.startsWith(String.fromCharCode(65 + i) + ")")).toBe(true));
  });

  test("ronda completa sin fallos: 100 % y todos los módulos bien", async ({ practice }) => {
    await practice.answerAll(() => true);
    await expect(practice.score).toHaveText("65/65");
    await expect(practice.percent).toHaveText("100% de aciertos · 0% de fallos");
    await expect(practice.gradeNumber).toHaveText("Nota estimada: 1000 / 1000");
    await expect(practice.gradeStatus).toContainText("Aprobado (mínimo 700)");
    await expect(practice.grade).toContainText("Te sobraron 21 preguntas sobre el mínimo para aprobar.");
    await expect(practice.quiz).toContainText("Vas listo para este nivel");
    await expect(practice.moduleRows).toHaveCount(13);
    await expect(practice.moduleRows.filter({ hasText: "Bien" })).toHaveCount(13);
    await expect(practice.quiz.getByRole("button", { name: "Practicar este módulo" })).toHaveCount(0);
    await expect(practice.missed).toHaveCount(0);
  });

  test("ronda completa con fallos: porcentaje, módulos a reforzar y preguntas falladas", async ({ practice }) => {
    /* Módulo 1: 0/5 (reforzar) · Módulo 2: 3/5 (reforzar un poco) · Módulo 3: 4/5 (bien) · resto perfecto */
    await practice.answerAll((mod, n) => mod === 1 ? false : mod === 2 ? n <= 3 : mod === 3 ? n <= 4 : true);

    await expect(practice.score).toHaveText("57/65");
    await expect(practice.percent).toHaveText("88% de aciertos · 12% de fallos");
    await expect(practice.gradeNumber).toHaveText("Nota estimada: 889 / 1000");
    await expect(practice.grade).toHaveClass(/pass/);
    await expect(practice.grade).toContainText("Te sobraron 13 preguntas");

    /* Ordenado del peor al mejor */
    await expect(practice.moduleRows.first()).toContainText("Módulo 1");
    await expect(practice.moduleRows.nth(1)).toContainText("Módulo 2");

    const m1 = practice.moduleRow(1), m2 = practice.moduleRow(2), m3 = practice.moduleRow(3);
    await expect(m1).toHaveClass(/low/);
    await expect(m1).toContainText("0/5 · 0%");
    await expect(m1).toContainText("Reforzar");
    await expect(m2).toHaveClass(/mid/);
    await expect(m2).toContainText("3/5 · 60%");
    await expect(m2).toContainText("Reforzar un poco");
    await expect(m3).toHaveClass(/good/);
    await expect(m3).toContainText("4/5 · 80%");
    await expect(m3.getByRole("button")).toHaveCount(0);
    await expect(practice.moduleRows.locator(".bar i").first()).toHaveAttribute("style", "width:0%");

    await expect(practice.quiz.getByRole("heading", { name: "Las 8 preguntas que fallaste" })).toBeVisible();
    await expect(practice.missed).toHaveCount(8);
    const firstMissed = practice.missed.first();
    await firstMissed.locator("summary").click();
    await expect(firstMissed).toHaveAttribute("open", "");
    await expect(firstMissed).toContainText(/La correcta es|Las correctas son/);
    await expect(firstMissed).toContainText("Pista para el examen:");
  });

  test.describe("nota estimada (100 + 900 × aciertos / total, se aprueba con 700)", () => {
    /* Módulos 1–8 bien (40 aciertos) y del módulo 9 las primeras `extra` */
    const upTo = extra => (mod, n) => mod <= 8 || (mod === 9 && n <= extra);

    test("40/65: no aprueba y dice cuántas faltaron", async ({ practice }) => {
      await practice.answerAll(upTo(0));
      await expect(practice.score).toHaveText("40/65");
      await expect(practice.gradeNumber).toHaveText("Nota estimada: 654 / 1000");
      await expect(practice.grade).toHaveClass(/fail/);
      await expect(practice.gradeStatus).toContainText("No aprobado (mínimo 700)");
      await expect(practice.grade).toContainText("Te faltaron 4 preguntas para aprobar.");
      await expect(practice.grade).toContainText("Es una estimación");
      /* Los mensajes de siempre siguen ahí */
      await expect(practice.quiz).toContainText("Repasa los pares que se confunden");
    });

    test("43/65 queda a una pregunta (695)", async ({ practice }) => {
      await practice.answerAll(upTo(3));
      await expect(practice.gradeNumber).toHaveText("Nota estimada: 695 / 1000");
      await expect(practice.grade).toHaveClass(/fail/);
      await expect(practice.grade).toContainText("Te faltó 1 pregunta para aprobar.");
    });

    test("44/65 aprueba justo en el mínimo (709)", async ({ practice }) => {
      await practice.answerAll(upTo(4));
      await expect(practice.gradeNumber).toHaveText("Nota estimada: 709 / 1000");
      await expect(practice.grade).toHaveClass(/pass/);
      await expect(practice.grade).toContainText("Aprobaste justo en el mínimo");
    });

    test("se traduce al cambiar de idioma", async ({ app, practice }) => {
      await practice.answerAll(upTo(0));
      await app.setLanguage("en");
      await expect(practice.gradeNumber).toHaveText("Estimated score: 654 / 1000");
      await expect(practice.gradeStatus).toContainText("Fail (minimum 700)");
      await expect(practice.grade).toContainText("You needed 4 more correct answers to pass.");
    });
  });

  test("'Practicar este módulo' abre una ronda solo de ese módulo", async ({ practice }) => {
    await practice.answerAll(mod => mod !== 5);
    await practice.moduleRow(5).getByRole("button", { name: "Practicar este módulo" }).click();

    await expect(practice.moduleSelect).toHaveValue("5");
    await expect(practice.counter).toHaveText("Pregunta 1 de 5");
    await expect(practice.moduleTag).toContainText("Módulo 5");
  });

  test("ronda de un módulo: 5 preguntas de ese módulo y sin desglose", async ({ app, practice }) => {
    await practice.selectModule(3);
    await expect(practice.session).toHaveText(/5 preguntas al azar de un banco de 10/);
    await practice.answerAll((mod, n) => {
      expect(mod).toBe(3);
      return n !== 2;
    });
    await expect(practice.score).toHaveText("4/5");
    await expect(practice.percent).toHaveText("80% de aciertos · 20% de fallos");
    await expect(practice.moduleRows).toHaveCount(0);
    await expect(practice.grade).toHaveCount(0);   /* la nota solo sale en la ronda completa */
    await expect(practice.missed).toHaveCount(1);
    await expect(practice.quiz.getByRole("heading", { name: "La pregunta que fallaste" })).toBeVisible();

    /* El módulo elegido se recuerda */
    await app.reload();
    await expect(practice.moduleSelect).toHaveValue("3");
  });

  test("reiniciar trae preguntas que no salieron en la ronda anterior", async ({ practice }) => {
    await practice.selectModule(4);
    const roundTexts = async () => {
      const texts = [];
      for (let i = 0; i < 5; i++) {
        texts.push(await practice.questionText.textContent());
        await practice.answer(true);
        await practice.next();
      }
      return texts;
    };
    const first = await roundTexts();
    await practice.quiz.getByRole("button", { name: "Reiniciar con preguntas nuevas" }).click();
    const second = await roundTexts();
    expect(second.filter(q => first.includes(q))).toEqual([]);
  });

  test("cambiar de idioma con la pregunta respondida conserva la corrección", async ({ app, practice }) => {
    await practice.answer(false);
    await app.setLanguage("en");
    await expect(practice.explanation).toContainText("Not quite.");
    await expect(practice.hits).toHaveText("Correct: 0");
    await expect(practice.nextButton).toHaveText("Next");
  });

  test("el resultado se traduce al cambiar de idioma", async ({ app, practice }) => {
    await practice.selectModule(1);
    await practice.answerAll(() => false);
    await app.setLanguage("en");
    await expect(practice.percent).toHaveText("0% correct · 100% wrong");
    await expect(practice.quiz.getByRole("heading", { name: "The 5 questions you missed" })).toBeVisible();
  });
});
