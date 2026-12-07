import Link from "next/link";
import { events, periodActs, planned, syncHealth } from "@/lib/queries";
import { syncAlerts } from "@/lib/sync-health";
import { RUN, weekState } from "@/lib/week";
import { bodyData } from "@/lib/body-server";
import { rolling } from "@/lib/stats";
import { addDays, range } from "@/lib/dates";
import { day, dec, hm, int, todayLocal } from "@/lib/fmt";
import { TimeChart } from "@/components/charts";
import { Card, Hero, Info, Legend } from "@/components/Head";
import { Segnali } from "@/components/v3/Segnali";
import { Polso } from "@/components/v3/Polso";
import { Misure } from "../salute/misure";
import { CONTEXT_LABEL, type Context } from "@/lib/readiness";

export const dynamic = "force-dynamic";

/** Corpo: recupero bene? Il semaforo di Oggi spiegato, con HRV, battito e sonno rispetto alla tua norma. */
export default async function Page({ searchParams }: { searchParams: Promise<{ g?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const evs = await events();
  const today = todayLocal();
  const b = await bodyData(today, 70);
  const { r } = b;
  const [wActs, wPlan] = await Promise.all([periodActs(addDays(today, -35)), planned(today, addDays(today, 7))]);
  const w = weekState(today, wActs, wPlan), cut = r.level === "rosso" ? null : w.la.cutTo;
  const km1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : dec(v, 1));
  const staleG = syncAlerts(await syncHealth()).find((a) => a.source === "garmin") ?? null;
  const days = range(addDays(today, -59), today);
  const val = (m: string) => { const s = b.ser(m); return days.map((d) => s.find((p) => p.day === d)?.value ?? null); };

  const hrv = val("hrv_night"), hrv7 = rolling(hrv, 7, 3);
  const lo = b.last("hrv_baseline_low"), hi = b.last("hrv_baseline_high");
  const rhr = val("resting_hr"), rhr30 = rolling(rhr, 30, 7);
  const sl = val("sleep_s").map((v) => (v ? v / 3600 : null)), sl7 = rolling(sl, 7, 3);
  const steps = b.ser("steps").filter((p) => p.day > addDays(today, -7));
  const stepsAvg = steps.length ? steps.reduce((a, p) => a + p.value, 0) / steps.length : null;
  const sleepWeek = sl.slice(-7).filter((v): v is number => v !== null);
  const sleepWeekAvg = sleepWeek.length >= 3 ? sleepWeek.reduce((a, v) => a + v, 0) / sleepWeek.length : null;
  const sig = (k: string) => r.signals.find((s) => s.key === k)!;
  const weights = b.checkins.filter((c) => c.weight).map((c) => ({ day: c.day, value: Number(c.weight) }));
  const recent = b.checkins.filter((c) => c.day > addDays(today, -14) && (c.feel || c.context.length));

  return (
    <div className="stack-l">
      <Hero icon="heart" back={{ href: "/v3/progressi", label: "Progressi" }} eyebrow={staleG ? `Recupero, con i dati${staleG.since ? ` del ${staleG.since}` : " vecchi"}: Garmin è fermo` : "Recupero, rispetto alla tua norma"} level={r.level} title={r.title} sub={cut && w.todayKm ? `Per il recupero la seduta di oggi va bene, senza forzare. È il carico della settimana a consigliare ${km1(cut)} km invece di ${km1(w.todayKm)}: lo trovi in Oggi.` : r.advice} />
      <div className="v3 dentro">
        <div className="colonne"><div className="ca">
        <section className="campo" aria-label="Sonno, variabilità e battito negli ultimi 14 giorni">
          <h2>Gli ultimi quattordici giorni</h2>
          <Segnali days={days.slice(-14)} sleep={sl.slice(-14)} hrv={hrv.slice(-14)} band={lo && hi ? { lo: lo.value, hi: hi.value } : null} rhr={rhr.slice(-14)} rhrAvg={rhr30[rhr30.length - 1] ?? null}
            labels={{ first: day(days[days.length - 14], { day: "numeric", month: "short" }), last: day(today, { day: "numeric", month: "short" }) }} />
          <p className="nota">Tratteggio: le 7 ore di sonno e la tua media del battito sui 30 giorni. Fascia chiara: la tua variabilità abituale. In blu scuro le notti sotto le 6 ore.</p>
        </section>
        <section className="sez">
          <h2>I quattro segnali</h2>
          {r.signals.map((x) => (
            <div key={x.key} className="riga piana"><div><p className="t">{x.label}</p><p className="d">{x.key === "hrv" && x.value ? `Media di 7 notti: ${x.text}` : x.text.replace(/^./, (c) => c.toUpperCase())}</p></div><p className={`v num${x.state === "warn" ? " att" : ""}`}>{x.value ? (() => { const v = x.value.replace(/\s*\(.*\)$/, ""), m = v.match(/^([\d.,]+)\s*(ms|bpm)$/); return m ? <>{m[1]}<span className="u">{m[2]}</span></> : v; })() : "–"}</p></div>
          ))}
          {r.softened && <p className="norma">Con il contesto di oggi ({r.context.map((c) => CONTEXT_LABEL[c].toLowerCase()).join(", ")}) battito e variabilità cambiano anche senza fatica: il giudizio ne tiene conto.</p>}
          <p className="norma">La domanda del mattino e il peso si inseriscono in <Link href="/v3">Oggi</Link> o nel <Link href="/v3/diario">Diario</Link>.</p>
        </section>
        </div><div className="cb">
        <Polso today={today} week={{ done: w.done, todo: w.todo, avg4: w.avg4 }} runs={wActs.filter((a) => RUN.includes(a.sport)).map((a) => ({ day: a.day, dist: a.dist }))} />
        </div></div>
      </div>

      <div className="grid g2">
        <Card title="Peso" icon="steps" aside={<Info title="Peso"><p>Una pesata alla settimana, sempre il lunedì al mattino a digiuno: le oscillazioni di tutti i giorni (acqua, glicogeno) confondono.</p><p>Obiettivo sostenibile: 0,3–0,5 kg a settimana; più veloce si perde qualità negli allenamenti.</p></Info>}>
          {weights.length ? (<>
            <p style={{ fontWeight: 600 }}>{`${dec(weights[weights.length - 1].value, 1)} kg il ${day(weights[weights.length - 1].day, { day: "numeric", month: "short" })}`}{weights.length > 1 ? ` · ${weights[weights.length - 1].value - weights[0].value >= 0 ? "+" : ""}${dec(weights[weights.length - 1].value - weights[0].value, 1)} kg dal ${day(weights[0].day, { day: "numeric", month: "short" })}` : ""}</p>
            {weights.length >= 5 && <TimeChart marks={evs} label="Peso" from={weights[0].day} to={today} fmt={(v) => dec(v, 1)} unit="kg" height={110}
              series={[{ name: "Peso", color: "var(--ink)", kind: "line", pts: weights.map((w) => ({ d: w.day, v: w.value })) }]} />}
          </>) : <p className="note">Nessuna pesata ancora: inseriscila nella domanda del mattino, una volta a settimana.</p>}
        </Card>

        <Card title="Movimento e diario" icon="steps">
          <p style={{ fontWeight: 600 }}>{stepsAvg ? `${int(stepsAvg)} passi al giorno nell'ultima settimana${stepsAvg >= 7000 ? "." : ": sotto i 7.000 consigliati."}` : "Passi non disponibili."}</p>
          {recent.length > 0 ? (
            <ul className="signals" style={{ marginTop: 10 }}>
              {recent.slice(-7).reverse().map((c) => (
                <li key={c.day}><span className={`ic ${c.feel && c.feel <= 2 ? "warn" : "ok"}`} aria-hidden="true">{c.feel ?? "–"}</span><span>{day(c.day, { weekday: "short", day: "numeric", month: "short" })}</span><span className="val">{c.context.map((x) => CONTEXT_LABEL[x as Context]?.toLowerCase() ?? x).join(", ")}</span></li>
              ))}
            </ul>
          ) : <p className="note" style={{ marginTop: 6 }}>Qui comparirà il diario della domanda del mattino.</p>}
        </Card>
      </div>

      <details className="piega" open={!!(sp.g || sp.from)}>
        <summary>Tutte le misure, per periodo<small>variabilità, sonno, battito, energia, stress, passi</small></summary>
        <Misure sp={sp} base="/corpo" />
      </details>
      <p className="note">Altura è uno strumento personale di allenamento, non un dispositivo medico.</p>
    </div>
  );
}
