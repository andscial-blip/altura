import "server-only";
import { goals, results, splitRows, runsCtx } from "@/lib/queries";
import { ctxChange, CTX_LABEL, monthlyEfficiency } from "@/lib/analysis";
import { addDays, daysBetween } from "@/lib/dates";
import { efforts, equivalent, estimates, estimateSeries, forecast, goalStatus, records, distKey, DISTS, type DistKey } from "@/lib/progress";

export const WINDOW = 90;
/** finestra per le stime da gara: le gare sono rare, un anno è il compromesso tra attualità e disponibilità */
export const RACE_WINDOW = 365;

/** Tutto quello che serve a Oggi e a Progressi: sforzi, stime di oggi e di 3 mesi fa, record, obiettivo in corso. */
export async function progressData(today: string) {
  const [rows, manual, gl, ctxRows] = await Promise.all([splitRows(), results(), goals(true), runsCtx(addDays(today, -400))]);
  const list = efforts(rows, manual);
  const from = addDays(today, -WINDOW);
  const est = estimates(list, from, today);
  const past = estimates(list, addDays(today, -WINDOW * 2), addDays(today, -WINDOW));
  const estRace = estimates(list, addDays(today, -RACE_WINDOW), today, true);
  const recAll = records(list), rec90 = records(list, from);

  // obiettivo in corso: la gara (o il test) attiva più vicina con distanza e tempo
  const race = gl.filter((g) => (g.kind === "gara" || g.kind === "test") && g.target_date && g.target_date >= today && g.target?.dist_m)
    .sort((a, b) => (a.kind === "gara" ? 0 : 1) - (b.kind === "gara" ? 0 : 1) || a.target_date!.localeCompare(b.target_date!))[0] ?? null;
  let goal = null as null | {
    id: string; name: string; kind: string; date: string; daysLeft: number; distM: number; key: DistKey | null;
    target: number | null; targetMin: number | null; targetMax: number | null; estimate: number | null; basis: (typeof est)[number]["from"] | null;
    status: ReturnType<typeof goalStatus>; series: { d: string; v: number | null }[];
    raceEstimate: number | null; raceBasis: (typeof est)[number]["from"] | null; raceStatus: ReturnType<typeof goalStatus>; raceSeries: { d: string; v: number | null }[];
  };
  if (race) {
    const t = race.target as Record<string, number | null>;
    const distM = Number(t.dist_m);
    const key = distKey(distM);
    const e = key ? est.find((x) => x.key === key) ?? null : null;
    const er = key ? estRace.find((x) => x.key === key) ?? null : null;
    const target = t.time_s ?? (t.time_min_s && t.time_max_s ? (t.time_min_s + t.time_max_s) / 2 : null);
    // stima nel tempo: fine di ogni mese degli ultimi 12 e oggi
    const ends: string[] = [];
    for (let i = 12; i >= 1; i--) { const d = new Date(today + "T12:00:00Z"); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - i + 1); d.setUTCDate(0); ends.push(d.toISOString().slice(0, 10)); }
    ends.push(today);
    const daysLeft = daysBetween(today, race.target_date!);
    goal = {
      id: race.id, name: race.name, kind: race.kind, date: race.target_date!, daysLeft, distM, key,
      target, targetMin: t.time_min_s ?? null, targetMax: t.time_max_s ?? null,
      estimate: e?.s ?? null, basis: e?.from ?? null, status: goalStatus(e?.s ?? null, target, distM, daysLeft),
      series: key ? estimateSeries(list, key, ends, WINDOW) : [],
      raceEstimate: er?.s ?? null, raceBasis: er?.from ?? null, raceStatus: goalStatus(er?.s ?? null, target, distM, daysLeft),
      raceSeries: key ? estimateSeries(list, key, ends, RACE_WINDOW, true) : [],
    };
  }
    // stima unica (ancorata a gare e test) per l'obiettivo e per le distanze classiche
  const fcBy = Object.fromEntries(DISTS.filter((d) => d.m >= 5000).map((d) => [d.key, forecast(list, d.m, today)])) as Partial<Record<DistKey, ReturnType<typeof forecast>>>;
  const fcGoal = goal ? forecast(list, goal.distM, today) : null;
  // tendenza della forma: una sola misura in tutta l'app, la stessa della pagina Forma. Metri per battito a parità di luogo
  // (il caldo della costa non si confronta con l'Italia), primo contro ultimo mese con almeno tre corse confrontabili; vale il luogo all'aperto con più corse.
  const months: string[] = [];
  for (let i = 11; i >= 0; i--) { const x = new Date(today.slice(0, 7) + "-15T12:00:00Z"); x.setUTCMonth(x.getUTCMonth() - i); months.push(x.toISOString().slice(0, 7)); }
  const changes = ctxChange(monthlyEfficiency(ctxRows, months).filter((x) => x.pts.some((q) => q.v !== null)));
  const bestCtx = [...changes].sort((x, y) => Number(x.ctx === "tapis") - Number(y.ctx === "tapis") || y.n - x.n)[0] ?? null;   // il luogo con più corse, non quello andato meglio
  const trendPct = bestCtx ? bestCtx.pct : null;
  const trend = trendPct === null ? null : trendPct > 3 ? "su" : trendPct < -3 ? "giu" : "stabile";
  const trendCtx = bestCtx ? { label: CTX_LABEL[bestCtx.ctx], from: bestCtx.from, to: bestCtx.to } : null;
  const goalFc = goal && fcGoal ? { ...fcGoal, gap: fcGoal.s - (goal.target ?? fcGoal.s), perKm: (fcGoal.s - (goal.target ?? fcGoal.s)) / (goal.distM / 1000) } : null;
  const test5k = goal?.target ? equivalent(goal.target, goal.distM, 5000) : null;

  // prossimo test (es. cronometro Runna) prima della gara: è lo sforzo che renderà la stima più affidabile
  const nextTest = gl.filter((g) => g.kind === "test" && g.target_date && g.target_date >= today && (!goal || g.target_date <= goal.date))
    .sort((a, b) => a.target_date!.localeCompare(b.target_date!))[0] ?? null;
  return { list, est, past, estRace, recAll, rec90, goal, manual, from, DISTS, nextTest: nextTest ? { name: nextTest.name, date: nextTest.target_date! } : null, fcBy, goalFc, trend, trendPct, trendCtx, test5k };
}
