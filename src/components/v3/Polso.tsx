import { dailyMulti } from "@/lib/queries";
import { pulse, type Pt } from "@/lib/pulse";
import { validDaily } from "@/lib/stats";
import { addDays } from "@/lib/dates";
import { day, dec, hm, int, todayLocal } from "@/lib/fmt";
import { daysBetween } from "@/lib/dates";
import { Anello } from "@/components/v3/Anello";
import { Dato } from "@/components/v3/Dato";

const METRICS = ["sleep_score", "sleep_s", "body_battery_high", "body_battery_low", "stress_avg", "hrv_night", "hrv_baseline_low", "hrv_baseline_high", "resting_hr", "steps"];
const km1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : dec(v, 1));

/**
 * Il polso di oggi: tre anelli (sonno, energia, settimana) e sei misure con il loro andamento su 14 giorni.
 * Ogni numero è quello misurato dall'orologio o contato dalle uscite; se non è di oggi, la tessera dice di che giorno è.
 */
export async function Polso({ today, week, runs, feel, weight }: { today: string; week: { done: number; todo: number; avg4: number | null } | null; runs: { day: string; dist: number | null }[]; feel?: number | null; weight?: { value: number; day: string } | null }) {
  const now = todayLocal();
  const dm = await dailyMulti(METRICS, 50 + Math.max(0, daysBetween(today, now)));
  const ser = (m: string): Pt[] => (dm[m] ?? []).map((p) => ({ day: p.day, value: validDaily(m, p.value) })).filter((p): p is Pt => p.value !== null);
  const P = (m: string) => pulse(ser(m), today);
  const when = (d: string | null) => (!d || d === today ? null : today === now && d === addDays(today, -1) ? "ieri" : day(d, { day: "numeric", month: "short" }));
  const note = (d: string | null, txt: string | null) => [when(d), txt].filter(Boolean).join(", ") || null;

  const score = P("sleep_score"), sleep = P("sleep_s"), bbH = P("body_battery_high"), bbL = P("body_battery_low");
  const hrv = P("hrv_night"), lo = P("hrv_baseline_low").last, hi = P("hrv_baseline_high").last, rhr = P("resting_hr"), stress = P("stress_avg"), steps = P("steps");
  const tot = week ? week.done + week.todo : 0;
  const FEEL = ["", "a pezzi", "stanco", "normale", "bene", "in forma"];
  // chilometri di corsa per giorno, ultimi 14 giorni
  const from = addDays(today, -13);
  const kmDay = Array.from({ length: 14 }, (_, i) => { const d = addDays(from, i); return runs.filter((r) => r.day === d).reduce((a, r) => a + (r.dist ?? 0), 0) / 1000; });
  const km7 = kmDay.slice(-7).reduce((a, v) => a + v, 0);

  return (
    <section className="polso" aria-label="Le misure di oggi">
      <div className="anelli">
        <Anello tone="cielo" label="Sonno" frac={score.last !== null ? score.last / 100 : null} big={score.last !== null ? int(score.last) : sleep.last !== null ? hm(sleep.last) : "–"}
          sub={note(score.lastDay ?? sleep.lastDay, score.last !== null && sleep.last !== null && sleep.lastDay === score.lastDay ? hm(sleep.last) : null)} alert={sleep.last !== null && sleep.last < 6 * 3600} />
        <Anello tone="prato" label="Energia" frac={bbH.last !== null ? bbH.last / 100 : null} big={bbH.last !== null ? int(bbH.last) : "–"}
          sub={note(bbH.lastDay, bbL.last !== null && bbL.lastDay === bbH.lastDay ? `minimo ${int(bbL.last)}` : null)} />
        {week ? <Anello label="Settimana" frac={tot > 0 ? week.done / tot : null} big={km1(week.done)} unit="km" sub={tot > 0 ? `di ${km1(tot)} previsti` : "nessun piano"} />
          : <Anello label="Sensazione" frac={feel ? feel / 5 : null} big={feel ? String(feel) : "–"} unit="su 5" sub={feel ? FEEL[feel] : "nessuna risposta"} alert={!!feel && feel <= 2} />}
      </div>
      <div className="dati tre-pc">
        <Dato href="/corpo" label="Variabilità" value={hrv.last !== null ? int(hrv.last) : "–"} unit="ms" values={hrv.spark} avg={hrv.avg}
          note={note(hrv.lastDay, lo !== null && hi !== null ? `fascia ${int(lo)}–${int(hi)}` : hrv.avg !== null ? `media ${int(hrv.avg)}` : null)} alert={hrv.last !== null && lo !== null && hrv.last < lo} />
        <Dato tone="cielo" href="/corpo" label="Battito a riposo" value={rhr.last !== null ? int(rhr.last) : "–"} unit="bpm" values={rhr.spark} avg={rhr.avg}
          note={note(rhr.lastDay, rhr.avg !== null ? `media ${int(rhr.avg)}` : null)} />
        <Dato tone="cielo" href="/corpo" label="Ore di sonno" value={sleep.last !== null ? hm(sleep.last) : "–"} values={sleep.spark.map((v) => (v === null ? null : v / 3600))} avg={sleep.avg !== null ? sleep.avg / 3600 : null} bars
          note={note(sleep.lastDay, sleep.avg !== null ? `media ${hm(sleep.avg)}` : null)} alert={sleep.last !== null && sleep.last < 6 * 3600} />
        <Dato tone="prato" href="/corpo" label="Stress" value={stress.last !== null ? int(stress.last) : "–"} values={stress.spark} avg={stress.avg}
          note={note(stress.lastDay, stress.avg !== null ? `media ${int(stress.avg)}` : null)} />
        <Dato tone="prato" href="/corpo" label="Passi" value={steps.last !== null ? int(steps.last) : "–"} values={steps.spark} avg={steps.avg} bars
          note={note(steps.lastDay, steps.avg !== null ? `media ${int(steps.avg)}` : null)} />
        <Dato href="/v3/piano" label="Corsa, 7 giorni" value={km1(km7)} unit="km" values={kmDay} bars
          note={week?.avg4 ? `media ${km1(week.avg4)} a settimana` : today === now ? "fino a oggi" : "fino a quel giorno"} />
        {weight !== undefined && <Dato href="/corpo" larga label="Peso" value={weight ? dec(weight.value, 1) : "–"} unit={weight ? "kg" : undefined} note={weight ? note(weight.day, null) ?? "pesata del giorno" : "nessuna pesata"} />}
      </div>
    </section>
  );
}

/** Altre quattro misure per la schermata Oggi: carica e consumo di energia, variabilità della settimana e, se c'è, la stima di gara. */
export async function PolsoExtra({ today, race }: { today: string; race: { time: string; days: number; name: string } | null }) {
  const dm = await dailyMulti(["body_battery_charged", "body_battery_drained", "hrv_week", "sleep_score"], 50);
  const ser = (m: string): Pt[] => (dm[m] ?? []).map((p) => ({ day: p.day, value: validDaily(m, p.value) })).filter((p): p is Pt => p.value !== null);
  const P = (m: string) => pulse(ser(m), today);
  const when = (d: string | null) => (!d || d === today ? null : d === addDays(today, -1) ? "ieri" : day(d, { day: "numeric", month: "short" }));
  const note = (d: string | null, txt: string | null) => [when(d), txt].filter(Boolean).join(", ") || null;
  const ch = P("body_battery_charged"), dr = P("body_battery_drained"), hw = P("hrv_week"), sc = P("sleep_score");
  return (
    <div className="dati">
      <Dato tone="prato" href="/corpo" label="Energia ricaricata" value={ch.last !== null ? `+${int(ch.last)}` : "–"} values={ch.spark} avg={ch.avg} bars note={note(ch.lastDay, ch.avg !== null ? `media +${int(ch.avg)}` : null)} />
      <Dato tone="prato" href="/corpo" label="Energia consumata" value={dr.last !== null ? `−${int(dr.last)}` : "–"} values={dr.spark} avg={dr.avg} bars note={note(dr.lastDay, dr.avg !== null ? `media −${int(dr.avg)}` : null)} />
      <Dato href="/corpo" label="Variabilità, 7 notti" value={hw.last !== null ? int(hw.last) : "–"} unit="ms" values={hw.spark} avg={hw.avg} note={note(hw.lastDay, hw.avg !== null ? `media ${int(hw.avg)}` : null)} />
      {race ? <Dato href="/v3/progressi" label="Stima di gara" value={race.time} note={`tra ${race.days} giorni`} />
        : <Dato tone="cielo" href="/corpo" label="Punteggio del sonno" value={sc.last !== null ? int(sc.last) : "–"} values={sc.spark} avg={sc.avg} note={note(sc.lastDay, sc.avg !== null ? `media ${int(sc.avg)}` : null)} />}
    </div>
  );
}
