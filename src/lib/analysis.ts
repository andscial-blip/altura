import { hmH } from "@/lib/coach";
/**
 * Analisi della forma (Altura 2.0): confronti fatti solo a parità di contesto, perché caldo, quota e tapis roulant
 * spostano battito ed efficienza del 10–20% senza che la forma cambi. Funzioni pure, testate in tests/analysis.test.ts.
 */
export type RunRow = { day: string; sport: string; dist: number; time: number; hr: number | null; load: number | null; gain?: number | null; gps: boolean; lat: number | null; lon: number | null };
export type Ctx = "italia" | "altopiano" | "costa" | "tapis" | "altro";
export const CTX_LABEL: Record<Ctx, string> = { italia: "Italia", altopiano: "Antananarivo (1.280 m)", costa: "Madagascar, costa", tapis: "Tapis roulant", altro: "Altrove" };
export const CTX_COLOR: Record<Ctx, string> = { italia: "var(--run)", altopiano: "var(--swim)", costa: "var(--ride)", tapis: "var(--aqua)", altro: "var(--oth)" };

/** Contesto di una corsa: tapis roulant (o senza GPS), poi il luogo dalla posizione di partenza. */
export function context(r: Pick<RunRow, "sport" | "gps" | "lat" | "lon">): Ctx {
  if (r.sport === "treadmill" || !r.gps || r.lat === null || r.lon === null) return "tapis";
  if (r.lat >= 35 && r.lat <= 48 && r.lon >= 6 && r.lon <= 19) return "italia";
  if (r.lat <= -11 && r.lat >= -26 && r.lon >= 43 && r.lon <= 51) return r.lat <= -18.4 && r.lat >= -19.4 && r.lon >= 47 && r.lon <= 48 ? "altopiano" : "costa";
  return "altro";
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
/**
 * Metri percorsi per battito: più è alto, meno costa lo stesso passo. Contano solo le corse confrontabili:
 * da 4 km in su, tra 25 e 90 minuti, con battito e con meno di 15 m di salita per km (se il dislivello è noto).
 * Temperatura e ripetute non sono corrette: per questo il mese usa la mediana e chiede almeno tre corse.
 */
export const eff = (r: RunRow) => (r.hr && r.dist >= 4000 && r.time >= 1500 && r.time <= 5400 && !(r.gain != null && r.gain / (r.dist / 1000) > 15) ? r.dist / ((r.time / 60) * r.hr) : null);
export const EFF_MIN_RUNS = 3;

/** Efficienza mediana per mese e per contesto (almeno tre corse confrontabili nel mese, altrimenti vuoto). */
export function monthlyEfficiency(rows: RunRow[], months: string[]) {
  const ctxs = (["italia", "costa", "altopiano", "tapis", "altro"] as Ctx[]).filter((c) => rows.some((r) => context(r) === c && eff(r)));
  return ctxs.map((c) => ({ ctx: c, pts: months.map((m) => { const v = rows.filter((r) => r.day.slice(0, 7) === m && context(r) === c).map(eff).filter((x): x is number => x !== null); return { m, n: v.length, v: v.length >= EFF_MIN_RUNS ? median(v) : null }; }) }));
}

/** Battito medio nelle corse fatte dentro una fascia di passo (s/km), per mese e contesto. */
export function hrAtPace(rows: RunRow[], months: string[], lo: number, hi: number) {
  const ok = rows.filter((r) => r.hr && r.dist >= 4000 && r.time > 0 && r.time / (r.dist / 1000) >= lo && r.time / (r.dist / 1000) < hi);
  const ctxs = (["italia", "costa", "altopiano", "tapis", "altro"] as Ctx[]).filter((c) => ok.some((r) => context(r) === c));
  return ctxs.map((c) => ({ ctx: c, pts: months.map((m) => { const v = ok.filter((r) => r.day.slice(0, 7) === m && context(r) === c).map((r) => r.hr!); return { m, n: v.length, v: v.length >= 2 ? mean(v) : null }; }) }));
}

/** Variazione dell'ultimo valore disponibile rispetto al primo, per contesto: è la frase "a parità di luogo". */
export function ctxChange(series: ReturnType<typeof monthlyEfficiency>) {
  return series.map((s) => { const p = s.pts.filter((x) => x.v !== null); if (p.length < 2) return null; const a = p[0], b = p[p.length - 1]; return { ctx: s.ctx, from: a.m, to: b.m, pct: (b.v! / a.v! - 1) * 100, n: s.pts.reduce((z, x) => z + x.n, 0) }; }).filter((x): x is NonNullable<typeof x> => x !== null);
}

export type Period = { runs: number; km: number; hours: number; longest: number; rhr: number | null; hrv: number | null; sleepH: number | null };
type Daily = { day: string; value: number };
/** Riepilogo di un periodo [from, to]: volume di corsa e medie del recupero. */
export function period(rows: RunRow[], d: { rhr: Daily[]; hrv: Daily[]; sleep: Daily[] }, from: string, to: string): Period {
  const r = rows.filter((x) => x.day >= from && x.day <= to);
  const avg = (xs: Daily[]) => mean(xs.filter((x) => x.day >= from && x.day <= to).map((x) => x.value));
  const sl = avg(d.sleep);
  return { runs: r.length, km: r.reduce((s, x) => s + x.dist, 0) / 1000, hours: r.reduce((s, x) => s + x.time, 0) / 3600, longest: r.reduce((m, x) => Math.max(m, x.dist), 0) / 1000, rhr: avg(d.rhr), hrv: avg(d.hrv), sleepH: sl === null ? null : sl / 3600 };
}

/** Carico per settimana (km e carico Garmin) con la media mobile delle 4 settimane precedenti. */
export function weeklyLoad(rows: RunRow[], weeks: string[], addDays: (d: string, n: number) => string) {
  const w = weeks.map((s) => { const r = rows.filter((x) => x.day >= s && x.day < addDays(s, 7)); return { week: s, km: r.reduce((a, x) => a + x.dist, 0) / 1000, load: r.reduce((a, x) => a + (x.load ?? 0), 0), noLoad: r.filter((x) => x.load === null).length }; });
  return w.map((x, i) => ({ ...x, avg4: i >= 4 ? (w[i - 1].km + w[i - 2].km + w[i - 3].km + w[i - 4].km) / 4 : null }));
}

/**
 * Cosa influenza il recupero: per ogni fattore del diario, differenza media della notte dopo (variabilità e battito a riposo
 * del giorno seguente) tra i giorni con e senza quel fattore. Serve un minimo di giorni per parte; è un'associazione, non una causa.
 */
export type DayFlag = { day: string; flags: string[] };
export function influences(days: DayFlag[], hrv: Daily[], rhr: Daily[], addDays: (d: string, n: number) => string, minN = 5) {
  const next = (xs: Daily[], d: string) => xs.find((x) => x.day === addDays(d, 1))?.value ?? null;
  const all = [...new Set(days.flatMap((d) => d.flags))];
  return all.map((f) => {
    const w = days.filter((d) => d.flags.includes(f)), wo = days.filter((d) => !d.flags.includes(f));
    const hv = (xs: DayFlag[]) => xs.map((d) => next(hrv, d.day)).filter((x): x is number => x !== null);
    const rv = (xs: DayFlag[]) => xs.map((d) => next(rhr, d.day)).filter((x): x is number => x !== null);
    const a = hv(w), b = hv(wo), c = rv(w), e = rv(wo);
    const ready = a.length >= minN && b.length >= minN;
    return { flag: f, n: a.length, need: Math.max(0, minN - a.length), ready, dHrv: ready ? mean(a)! - mean(b)! : null, dRhr: ready && c.length >= minN && e.length >= minN ? mean(c)! - mean(e)! : null };
  }).sort((x, y) => Math.abs(y.dHrv ?? 0) - Math.abs(x.dHrv ?? 0));
}

/** Sintesi di una settimana conclusa, in frasi. */
export function weekSummary(w: { km: number; avg4: number | null; runs: number; hours: number; longest: number; planned: number; done: number; easyPct: number | null; rhr: number | null; rhrPrev: number | null; hrv: number | null; hrvPrev: number | null; sleepH: number | null }) {
  const n1 = (v: number) => v.toLocaleString("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), n0 = (v: number) => Math.round(v).toLocaleString("it-IT");
  const out: string[] = [];
  if (!w.runs) return ["Nessuna corsa registrata."];
  out.push(`${w.runs} ${w.runs === 1 ? "corsa" : "corse"}, ${n1(w.km)} km in ${hmH(w.hours)}; la più lunga ${n1(w.longest)} km.${w.avg4 ? (Math.abs(w.km / w.avg4 - 1) < 0.01 ? " In linea con la media delle 4 settimane prima." : ` ${w.km >= w.avg4 ? "+" : "−"}${n0(Math.abs((w.km / w.avg4 - 1) * 100))}% sulla media delle 4 settimane prima.`) : ""}`);
  if (w.planned) out.push(w.done >= w.planned ? `Piano rispettato: ${w.done} sedute su ${w.planned}.` : `Piano: ${w.done} sedute su ${w.planned}.`);
  if (w.easyPct !== null) out.push(`${n0(w.easyPct * 100)}% del tempo a intensità facile${w.easyPct < 0.65 ? ": troppo poco, rallenta i facili" : ""}.`);
  if (w.rhr !== null && w.rhrPrev !== null) out.push(`Battito a riposo medio ${n0(w.rhr)} (${Math.abs(w.rhr - w.rhrPrev) < 0.05 ? "come la settimana prima" : `${w.rhr - w.rhrPrev >= 0 ? "+" : "−"}${n1(Math.abs(w.rhr - w.rhrPrev))} sulla settimana prima`})${w.hrv !== null && w.hrvPrev !== null ? `, variabilità ${n0(w.hrv)} ms (${w.hrv - w.hrvPrev >= 0 ? "+" : "−"}${n1(Math.abs(w.hrv - w.hrvPrev))})` : ""}.`);
  if (w.sleepH !== null) out.push(`Sonno medio ${hmH(w.sleepH)}${w.sleepH < 7 ? ": sotto le 7 consigliate" : ""}.`);
  return out;
}
