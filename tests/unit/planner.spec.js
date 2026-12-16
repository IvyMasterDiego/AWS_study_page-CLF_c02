// @ts-check
const { test, expect } = require("@playwright/test");
const { loadApp } = require("./load-app");

const app = loadApp("es");
const { buildPlan, dayDiff, addDays, TOPIC_META } = app;
const KEYS = Object.keys(TOPIC_META);
const TOTAL_MIN = KEYS.reduce((s, k) => s + TOPIC_META[k].min, 0);

const d = (iso) => { const [y, m, dd] = iso.split("-").map(Number); return new Date(y, m - 1, dd); };
const base = { start: d("2026-03-02"), exam: null, blocked: [], minWeek: 90, minWeekend: 180, skip: [] };
const scheduled = plan => plan.days.flatMap(x => x.keys);

test.describe("planner: utilidades de fecha", () => {
  test("dayDiff cuenta días de calendario, también con cambio de horario", () => {
    expect(dayDiff(d("2026-03-02"), d("2026-04-01"))).toBe(30);
    expect(dayDiff(d("2026-03-07"), d("2026-03-09"))).toBe(2);   /* cambio de horario en EE. UU. */
    expect(dayDiff(d("2026-03-02"), d("2026-03-02"))).toBe(0);
    expect(dayDiff(d("2026-03-03"), d("2026-03-02"))).toBe(-1);
  });

  test("addDays no modifica la fecha original", () => {
    const a = d("2026-12-31");
    expect(addDays(a, 1)).toEqual(d("2027-01-01"));
    expect(a).toEqual(d("2026-12-31"));
  });
});

test.describe("planner: sin fecha de examen", () => {
  test("agenda todos los temas una sola vez y en orden", () => {
    const plan = buildPlan(base);
    expect(scheduled(plan)).toEqual(KEYS);
    expect(plan.needMin).toBe(TOTAL_MIN);
    expect(plan.dropped).toEqual([]);
  });

  test("ningún día pasa su tiempo, salvo que tenga un solo tema", () => {
    for (const plan of [buildPlan(base), buildPlan({ ...base, minWeek: 30, minWeekend: 30 })]) {
      for (const day of plan.days) {
        if (day.keys.length > 1) expect(day.min).toBeLessThanOrEqual(day.cap);
      }
    }
  });

  test("nunca usa días bloqueados", () => {
    const plan = buildPlan({ ...base, blocked: [0, 6, 3] });
    for (const day of plan.days) expect([0, 6, 3]).not.toContain(day.date.getDay());
    expect(scheduled(plan)).toEqual(KEYS);
  });

  test("si se bloquean los 7 días, los ignora", () => {
    const plan = buildPlan({ ...base, blocked: [0, 1, 2, 3, 4, 5, 6] });
    expect(scheduled(plan)).toEqual(KEYS);
  });

  test("los temas ya hechos (skip) no se agendan", () => {
    const plan = buildPlan({ ...base, skip: ["m1", "acct"] });
    expect(scheduled(plan)).toEqual(KEYS.filter(k => k !== "m1" && k !== "acct"));
  });
});

test.describe("planner: con fecha de examen", () => {
  test("con tiempo de sobra: todo antes del examen y la víspera al final", () => {
    const plan = buildPlan({ ...base, exam: d("2026-04-15") });
    const days = plan.days.filter(x => x.keys.length);
    expect([...scheduled(plan)].sort()).toEqual([...KEYS].sort());
    expect(plan.dropped).toEqual([]);
    expect(plan.overload).toBe(0);
    for (const day of plan.days) expect(day.date < d("2026-04-15")).toBe(true);
    expect(days[days.length - 1].keys).toContain("eve");
    expect(plan.days[plan.days.length - 1].keys).toContain("eve");
  });

  test("el orden de estudio se respeta al repartir", () => {
    const plan = buildPlan({ ...base, exam: d("2026-04-15") });
    const order = scheduled(plan);
    expect(order.filter(k => k !== "eve")).toEqual(KEYS.filter(k => k !== "eve"));
  });

  test("si no alcanza, quita primero los opcionales y luego los importantes; nunca los esenciales", () => {
    const tight = buildPlan({ ...base, exam: d("2026-03-06") });
    expect(tight.dropped.length).toBeGreaterThan(0);
    const pri = k => TOPIC_META[k].pri;
    expect(tight.dropped.every(k => pri(k) !== 1)).toBe(true);
    const firstPri2 = tight.dropped.findIndex(k => pri(k) === 2);
    if (firstPri2 >= 0) expect(tight.dropped.slice(firstPri2).every(k => pri(k) === 2)).toBe(true);
    const essentials = KEYS.filter(k => pri(k) === 1);
    expect(scheduled(tight)).toEqual(expect.arrayContaining(essentials));
  });

  test("marca sobrecarga cuando ni los esenciales caben", () => {
    const plan = buildPlan({ ...base, exam: d("2026-03-04"), minWeek: 30 });
    expect(plan.overload).toBeGreaterThan(1.05);
    expect(plan.needMin).toBeGreaterThan(plan.haveMin);
  });

  test("sin días disponibles antes del examen devuelve noTime", () => {
    const plan = buildPlan({ ...base, exam: d("2026-03-03"), blocked: [1] });
    expect(plan.noTime).toBe(true);
    expect(plan.days).toEqual([]);
  });

  test("los minutos de cada día suman los de sus temas", () => {
    const plan = buildPlan({ ...base, exam: d("2026-03-20") });
    for (const day of plan.days) {
      expect(day.min).toBe(day.keys.reduce((s, k) => s + TOPIC_META[k].min, 0));
    }
  });
});
