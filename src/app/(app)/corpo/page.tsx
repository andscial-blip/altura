import Link from "next/link";
import { events } from "@/lib/queries";
import { bodyData } from "@/lib/body-server";
import { rolling } from "@/lib/stats";
import { addDays, range } from "@/lib/dates";
import { day, dec, hm, int, todayLocal } from "@/lib/fmt";
import { TimeChart } from "@/components/charts";
import { Card, Hero, Info, Legend } from "@/components/Head";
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
      <Hero icon="heart" back={{ href: "/v3/progressi", label: "Progressi" }} eyebrow="Recupero · rispetto alla tua norma" level={r.level} title={r.title} sub={r.advice} />
      <div className="card">
        <ul className="signals">
          {r.signals.map((s) => (
            <li key={s.key}>
              <span className={`ic ${s.state}`} aria-hidden="true">{s.state === "ok" ? "✓" : s.state === "warn" ? "!" : "–"}</span>
              <span><b style={{ fontWeight: 600 }}>{s.label}</b>: {s.text}</span>
              <span className="val">{s.value ?? ""}</span>
            </li>
          ))}
        </ul>
        {r.softened && <p className="note" style={{ marginTop: 8 }}>Con il contesto di oggi ({r.context.map((c) => CONTEXT_LABEL[c].toLowerCase()).join(", ")}) battito e variabilità cambiano anche senza fatica: il rosso diventa giallo.</p>}
      </div>
      <p className="note">La domanda del mattino e il peso si inseriscono in <Link href="/">Oggi</Link> o nel <Link href="/diario">Diario</Link>.</p>

      <div className="grid g2">
        <Card title="Peso" icon="steps" aside={<Info title="Peso"><p>Una pesata alla settimana, sempre il lunedì al mattino a digiuno: le oscillazioni di tutti i giorni (acqua, glicogeno) confondono.</p><p>Obiettivo sostenibile: 0,3–0,5 kg a settimana; più veloce si perde qualità negli allenamenti.</p></Info>}>
          {weights.length ? (<>
            <p style={{ fontWeight: 600 }}>{`${dec(weights[weights.length - 1].value, 1)} kg il ${day(weights[weights.length - 1].day, { day: "numeric", month: "short" })}`}{weights.length > 1 ? ` · ${weights[weights.length - 1].value - weights[0].value >= 0 ? "+" : ""}${dec(weights[weights.length - 1].value - weights[0].value, 1)} kg dal ${day(weights[0].day, { day: "numeric", month: "short" })}` : ""}</p>
            {weights.length > 1 && <TimeChart marks={evs} label="Peso" from={weights[0].day} to={today} fmt={(v) => dec(v, 1)} unit="kg" height={110}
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

      <Misure sp={sp} base="/corpo" />
      <p className="note">Altura è uno strumento personale di allenamento, non un dispositivo medico.</p>
    </div>
  );
}
