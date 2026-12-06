import { describe, expect, it } from "vitest";
import { coach, daySummary, type CoachInput } from "@/lib/coach";

const base: CoachInput = {
  readiness: { level: "verde", title: "Recupero nella norma.", advice: "Via libera.", signals: [{ label: "Sonno", state: "ok", text: "durata sufficiente", value: "8 h" }] },
  staleSources: [], week: { doneKm: 30, plannedKm: 10, avg4: 38, lastFull: null }, peak: null, intensity: { easy: 0.82, ok: true },
  trend: { dir: "su", pct: 3.2 }, goal: { name: "Verona", days: 70, target: 5697, estimate: 5790, lo: 5670, hi: 5910, confidence: "media", anchorAgeDays: 169 },
  test: { name: "5 km", days: 33 }, next: [{ day: "2026-12-07", title: "10 km facile", hard: false }, { day: "2026-12-11", title: "Corto veloce", hard: true }],
};
const by = (i: CoachInput, k: string) => coach(i).find((a) => a.key === k)!;

describe("coach a regole", () => {
  it("carico nella norma: verde, con i numeri", () => {
    const a = by(base, "carico");
    expect(a.level).toBe("verde");
    expect(a.a).toContain("40 km");
  });
  it("carico oltre il +30% o lungo oltre il +10%: giallo", () => {
    expect(by({ ...base, week: { ...base.week, doneKm: 51.5, plannedKm: 20, avg4: 38 } }, "carico").level).toBe("giallo");
    expect(by({ ...base, peak: { title: "Lungo 23 km", pct: 57, warn: true } }, "carico").level).toBe("giallo");
  });
  it("obiettivo: scarto entro il 3% giallo, stima vecchia segnalata", () => {
    const a = by(base, "obiettivo");
    expect(a.level).toBe("giallo");
    expect(a.a).toContain("1:33");            // 93 secondi
    expect(a.why.join(" ")).toContain("6 mesi fa");
  });
  it("senza dati non inventa", () => {
    const a = coach({ ...base, intensity: null, trend: null, goal: null, week: { doneKm: 0, plannedKm: 0, avg4: null, lastFull: null }, staleSources: ["Garmin"] });
    expect(a.filter((x) => x.level === "na").map((x) => x.key).sort()).toEqual(["carico", "intensita", "obiettivo", "tendenza"]);
    expect(a.find((x) => x.key === "recupero")!.why.join(" ")).toContain("Garmin non si aggiorna");
  });
  it("seduta dura subito e semaforo giallo: prudenza", () => {
    const a = by({ ...base, readiness: { ...base.readiness, level: "giallo" }, next: [{ day: "2026-12-07", title: "Ripetute", hard: true }] }, "prossimi");
    expect(a.level).toBe("giallo");
  });
});

describe("riepilogo del giorno", () => {
  it("attività, sonno corto e battito alto", () => {
    const s = daySummary({ acts: [{ sport: "run", km: 23.5, min: 119.72, load: 85 }], planned: [], sleepH: 5.2, rhr: 62, rhrAvg: 55, hrv: 30, hrvLo: 38, feel: 2, isPast: true });
    expect(s[0]).toContain("23,5 km in 2 h 0 min, carico 85");
    expect(s.join(" ")).toContain("Sonno corto");
    expect(s.join(" ")).toContain("+7");
    expect(s.join(" ")).toContain("sotto la tua fascia");
  });
  it("giorno passato senza niente: lo dice; seduta non svolta segnalata", () => {
    const s = daySummary({ acts: [], planned: [{ title: "9 km facile", state: "programmato" }], sleepH: null, rhr: null, rhrAvg: null, hrv: null, hrvLo: null, feel: null, isPast: true });
    expect(s).toEqual(["Nessuna attività registrata.", "In programma e non svolta: «9 km facile»."]);
  });
});
