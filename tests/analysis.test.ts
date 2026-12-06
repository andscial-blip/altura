import { describe, expect, it } from "vitest";
import { context, ctxChange, eff, hrAtPace, influences, monthlyEfficiency, period, weeklyLoad, weekSummary, type RunRow } from "@/lib/analysis";

const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const run = (day: string, o: Partial<RunRow> = {}): RunRow => ({ day, sport: "run", dist: 10000, time: 3300, hr: 150, load: 100, gps: true, lat: -13.69, lon: 48.46, ...o });

describe("contesto", () => {
  it("riconosce luogo e tapis roulant", () => {
    expect(context(run("2026-11-01"))).toBe("costa");
    expect(context(run("2026-11-01", { lat: 37.93, lon: 14.0 }))).toBe("italia");
    expect(context(run("2026-11-01", { lat: -18.9, lon: 47.5 }))).toBe("altopiano");
    expect(context(run("2026-11-01", { sport: "treadmill" }))).toBe("tapis");
    expect(context(run("2026-11-01", { gps: false, lat: null, lon: null }))).toBe("tapis");
    expect(context(run("2026-11-01", { lat: 48.85, lon: 2.35 }))).toBe("altro");
  });
});

describe("efficienza e battito a parità di contesto", () => {
  const rows = [run("2026-10-03", { hr: 155 }), run("2026-10-10", { hr: 155 }), run("2026-10-17", { hr: 170 }), run("2026-11-03", { hr: 148 }), run("2026-11-10", { hr: 148 }), run("2026-11-17", { hr: 120 }), run("2026-11-12", { sport: "treadmill", hr: 130 })];
  it("mediana mensile solo con almeno tre corse (una seduta anomala non la sposta)", () => {
    const s = monthlyEfficiency(rows, ["2026-10", "2026-11"]);
    const costa = s.find((x) => x.ctx === "costa")!;
    expect(costa.pts[0].v).toBeCloseTo(10000 / (55 * 155), 4);
    expect(s.find((x) => x.ctx === "tapis")!.pts[1].v).toBeNull();     // una sola corsa
    expect(ctxChange(s)[0].pct).toBeCloseTo((155 / 148 - 1) * 100, 1);
  });
  it("corse corte o senza battito non contano", () => {
    expect(eff(run("2026-11-01", { dist: 3000 }))).toBeNull();
    expect(eff(run("2026-11-01", { hr: null }))).toBeNull();
    expect(eff(run("2026-11-01", { time: 100 * 60, dist: 18000 }))).toBeNull();   // oltre 90 minuti
    expect(eff(run("2026-11-01", { gain: 300 }))).toBeNull();                      // 30 m di salita per km
    expect(eff(run("2026-11-01", { gain: 80 }))).not.toBeNull();
  });
  it("battito nella fascia di passo", () => {
    const s = hrAtPace(rows, ["2026-10", "2026-11"], 320, 340);
    expect(s.find((x) => x.ctx === "costa")!.pts.map((p) => p.v)).toEqual([160, (148 + 148 + 120) / 3]);
    expect(hrAtPace(rows, ["2026-10"], 240, 300)).toEqual([]);
  });
});

describe("periodi e carico", () => {
  it("riepilogo del periodo", () => {
    const p = period([run("2026-11-03"), run("2026-11-10", { dist: 15000, time: 5000 })], { rhr: [{ day: "2026-11-05", value: 55 }, { day: "2026-12-01", value: 70 }], hrv: [], sleep: [{ day: "2026-11-05", value: 27000 }] }, "2026-11-01", "2026-11-30");
    expect(p).toMatchObject({ runs: 2, km: 25, longest: 15, rhr: 55, hrv: null, sleepH: 7.5 });
  });
  it("media delle 4 settimane precedenti", () => {
    const weeks = Array.from({ length: 6 }, (_, i) => addDays("2026-10-05", 7 * i));
    const rows = weeks.map((w, i) => run(addDays(w, 1), { dist: (i + 1) * 10000 }));
    const l = weeklyLoad(rows, weeks, addDays);
    expect(l[3].avg4).toBeNull();
    expect(l[4].avg4).toBe(25);
    expect(l[5].km).toBe(60);
  });
});

describe("cosa influenza il recupero", () => {
  const days = Array.from({ length: 12 }, (_, i) => ({ day: addDays("2026-11-01", i), flags: i % 2 ? ["alcol"] : [] }));
  const hrv = days.map((d, i) => ({ day: addDays(d.day, 1), value: i % 2 ? 38 : 48 }));
  it("differenza della notte dopo, con minimo di giorni", () => {
    const r = influences(days, hrv, [], addDays, 5);
    expect(r[0]).toMatchObject({ flag: "alcol", ready: true, n: 6 });
    expect(r[0].dHrv).toBeCloseTo(-10);
    expect(r[0].dRhr).toBeNull();
  });
  it("pochi giorni: non pronto, dice quanti ne servono", () => {
    const r = influences(days.slice(0, 5), hrv, [], addDays, 5);
    expect(r[0]).toMatchObject({ ready: false, need: 3, dHrv: null });
  });
});

describe("sintesi della settimana", () => {
  it("frasi dai dati presenti", () => {
    const s = weekSummary({ km: 51.5, avg4: 38, runs: 5, hours: 4.5, longest: 23.5, planned: 5, done: 5, easyPct: 0.6, rhr: 58, rhrPrev: 54, hrv: 42, hrvPrev: 47, sleepH: 6.5 });
    expect(s[0]).toContain("+36%");
    expect(s[1]).toContain("Piano rispettato");
    expect(s[2]).toContain("rallenta");
    expect(s[3]).toContain("+4,0");
    expect(s[4]).toContain("sotto le 7");
  });
  it("settimana vuota", () => expect(weekSummary({ km: 0, avg4: 30, runs: 0, hours: 0, longest: 0, planned: 0, done: 0, easyPct: null, rhr: null, rhrPrev: null, hrv: null, hrvPrev: null, sleepH: null })).toEqual(["Nessuna corsa registrata."]));
});
