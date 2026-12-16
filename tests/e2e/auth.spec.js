// @ts-check
const { test, expect } = require("./support/fixtures");

/* Firebase está sustituido por tests/e2e/support/firebase-mock.js: nunca se toca el proyecto real. */

test.describe("Cuenta y avance en la nube", () => {
  test.beforeEach(async ({ app }) => { await app.goto(); });

  test("el botón abre y cierra el diálogo de cuenta", async ({ auth }) => {
    await expect(auth.openButton).toHaveText(/Entrar/);
    await auth.open();
    await expect(auth.dialog).toBeVisible();
    await expect(auth.user).toBeVisible();
    await auth.close.click();
    await expect(auth.dialog).toBeHidden();
  });

  test("Escape cierra el diálogo", async ({ auth, page }) => {
    await auth.open();
    await page.keyboard.press("Escape");
    await expect(auth.dialog).toBeHidden();
  });

  test("valida usuario y contraseña antes de enviar", async ({ auth }) => {
    await auth.open();
    await auth.submit("ab", "secreto1");
    await expect(auth.message).toHaveText("Usuario: 3 a 30 letras, números, punto, guion o guion bajo.");
    await auth.submit("con espacio", "secreto1");
    await expect(auth.message).toHaveText(/Usuario: 3 a 30/);
    /* La contraseña corta la frena el propio navegador (minlength="6") antes de enviar */
    await auth.submit("diego", "123");
    expect(await auth.pass.evaluate(el => /** @type {HTMLInputElement} */ (el).validity.tooShort)).toBe(true);
    await expect(auth.dialog).toBeVisible();
    expect((await auth.mockState()).calls ?? []).toEqual([]);
  });

  test("crear cuenta inicia sesión y muestra el usuario", async ({ auth }) => {
    await auth.open();
    await auth.submit("Diego", "secreto1", "create");
    await expect(auth.dialog).toBeHidden();
    await expect(auth.openButton).toHaveText(/diego/);

    const state = await auth.mockState();
    expect(Object.keys(state.users)).toEqual(["diego@clf-c02.app"]);

    await auth.open();
    await expect(auth.who).toHaveText("Conectado como diego");
    await expect(auth.user).toBeHidden();
  });

  test("errores de Firebase se muestran traducidos", async ({ auth }) => {
    await auth.open();
    await auth.submit("diego", "secreto1", "create");
    await auth.open();
    await auth.logout.click();
    await expect(auth.openButton).toHaveText(/Entrar/);

    await auth.open();
    await auth.submit("diego", "otraclave", "create");
    await expect(auth.message).toHaveText("Ese usuario ya existe. Prueba con Entrar.");
    await auth.submit("diego", "otraclave", "enter");
    await expect(auth.message).toHaveText("Usuario o contraseña incorrectos.");
    await auth.submit("diego", "secreto1", "enter");
    await expect(auth.dialog).toBeHidden();
    await expect(auth.openButton).toHaveText(/diego/);
  });

  test("con sesión, el avance se sube a la nube", async ({ auth, plan }) => {
    await auth.open();
    await auth.submit("diego", "secreto1", "create");
    await expect(auth.openButton).toHaveText(/diego/);

    await plan.topicCheckboxes().first().check();
    await expect.poll(async () => {
      const doc = (await auth.mockState()).docs?.["progress/uid-diego"];
      return doc && JSON.parse(doc.data["clf-checks"] || "{}");
    }, { message: "el avance llega al documento de Firestore" }).toMatchObject({ "c-m1": true });
  });

  test("al entrar en otro dispositivo se baja el avance guardado", async ({ app, auth, plan, page }) => {
    /* Cuenta que ya existe en la "nube" con un tema hecho y fecha de examen */
    await page.evaluate(() => {
      const remote = {
        "clf-checks": JSON.stringify({ "c-m1": true, "c-acct": true }),
        "clf-plan": JSON.stringify({ exam: "2026-04-01", blocked: [], minWeek: 90, minWeekend: 180, start: "2026-03-02", skip: [] }),
      };
      localStorage.setItem("__fbmock", JSON.stringify({
        users: { "ana@clf-c02.app": "secreto1" },
        docs: { "progress/uid-ana": { data: remote, updated: Date.now() } },
        current: null, calls: [],
      }));
    });
    await app.reload();

    await auth.open();
    await auth.submit("ana", "secreto1");
    await expect(plan.progressText).toHaveText("2 / 20");
    await expect(app.countdown).toContainText("Faltan 30 días");
  });

  test.describe("sin Firebase disponible", () => {
    test.use({ firebase: "off" });
    test("oculta el botón de cuenta y la página sigue funcionando", async ({ auth, plan }) => {
      await expect(auth.openButton).toBeHidden();
      await plan.topicCheckboxes().first().check();
      await expect(plan.progressText).toHaveText("1 / 20");
    });
  });
});
