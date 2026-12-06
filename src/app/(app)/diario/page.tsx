import Link from "next/link";
import { activities, checkins, dailyMulti, periodActs, planned } from "@/lib/queries";
import { thumbs } from "@/lib/track";
import { daySummary } from "@/lib/coach";
import { validDaily } from "@/lib/stats";
import { addDays, daysBetween, monday } from "@/lib/dates";
import { day as fday, dec, hm, int, SOURCE_LABEL, todayLocal } from "@/lib/fmt";
import { Card, Empty, Hero, Num } from "@/components/Head";
import { ActCard } from "@/components/Act";
import { CheckIn } from "@/components/CheckIn";
import { DayExtra } from "@/components/DayExtra";
import { Icon } from "@/components/Icon";
import { AutoSave } from "@/components/AutoSave";
import { CONTEXT_LABEL, type Context } from "@/lib/readiness";
import { saveNote } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Diario · Altura" };

const METRICS = ["resting_hr", "hrv_night", "hrv_baseline_low", "sleep_s", "sleep_score", "stress_avg", "body_battery_high", "body_battery_low", "steps"];
const FEEL = ["", "Molto stanco", "Stanco", "Normale", "Bene", "Benissimo"];
const TYPE_LABEL: Record<string, string> = { facile: "Facile", qualita: "Qualità", lungo: "Lungo", gara: "Gara", test: "Test", forza: "Forza" };

/** Diario: una scheda al giorno. Cosa ho fatto, come stavo, cosa era in programma, la mia nota. Tutto da dati presenti, con la fonte. */
export default async function Page({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const today = todayLocal();
  const sp = await searchParams;
  const d = sp.g && /^\d{4}-\d{2}-\d{2}$/.test(sp.g) && sp.g <= today ? sp.g : today;
  const mon = monday(d);
  const back = daysBetween(mon, today) + 40;
  const [acts, plan, dm, cks, weekActs] = await Promise.all([
    activities({ from: d, to: d, limit: 20, sort: "vecchie" }), planned(mon, addDays(mon, 6)), dailyMulti(METRICS, back), checkins(addDays(mon, -1)), periodActs(mon),
  ]);
  const th = await thumbs(acts.map((a) => a.id));
  const m = (k: string) => { const p = (dm[k] ?? []).find((x) => x.day === d); const v = p ? validDaily(k, p.value) : null; return v === null || !p ? null : { value: v, source: p.source }; };
  const rhrPrev = (dm.resting_hr ?? []).filter((x) => x.day < d && x.day >= addDays(d, -30)).map((x) => x.value);
  const rhrAvg = rhrPrev.length >= 7 ? rhrPrev.reduce((a, b) => a + b, 0) / rhrPrev.length : null;
  const ck = cks.find((c) => c.day === d) ?? null;
  const lastW = [...cks].reverse().find((c) => c.weight);
  const dayPlan = plan.filter((p) => p.day === d && p.state !== "rimosso");
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const rhr = m("resting_hr"), hrv = m("hrv_night"), lo = m("hrv_baseline_low"), sleep = m("sleep_s"), score = m("sleep_score"), stress = m("stress_avg"), bbH = m("body_battery_high"), bbL = m("body_battery_low"), steps = m("steps");
  const summary = daySummary({
    acts: acts.map((a) => ({ sport: a.sport, km: Number(a.distance_m ?? 0) / 1000, min: Number(a.moving_s ?? a.elapsed_s ?? 0) / 60, load: a.training_load === null ? null : Number(a.training_load) })),
    planned: dayPlan.map((p) => ({ title: p.title, state: p.state })), sleepH: sleep ? sleep.value / 3600 : null, rhr: rhr?.value ?? null, rhrAvg, hrv: hrv?.value ?? null, hrvLo: lo?.value ?? null, feel: ck?.feel ?? null, isPast: d < today,
  });
  const body = [
    sleep && { l: "Sonno", v: hm(sleep.value), u: "", s: sleep.source, f: score ? `punteggio ${int(score.value)}` : null },
    hrv && { l: "Variabilità notturna", v: int(hrv.value), u: "ms", s: hrv.source, f: lo ? (hrv.value < lo.value ? "sotto la tua fascia" : "nella tua fascia") : null },
    rhr && { l: "Battito a riposo", v: int(rhr.value), u: "bpm", s: rhr.source, f: rhrAvg ? `media 30 giorni ${int(rhrAvg)}` : null },
    stress && { l: "Stress medio", v: int(stress.value), u: "", s: stress.source, f: "scala Garmin 0–100" },
    bbH && bbL && { l: "Body Battery", v: `${int(bbL.value)}–${int(bbH.value)}`, u: "", s: bbH.source, f: "minimo e massimo del giorno" },
    steps && { l: "Passi", v: int(steps.value), u: "", s: steps.source, f: null },
  ].filter(Boolean) as { l: string; v: string; u: string; s: string; f: string | null }[];

  return (
    <div className="stack-l">
      <Hero icon="calendar" level="na" eyebrow={`Diario · ${d === today ? "oggi" : d === addDays(today, -1) ? "ieri" : `${daysBetween(d, today)} giorni fa`}`} title={fday(d, { weekday: "long", day: "numeric", month: "long" })}>
      <nav className="weekstrip" aria-label="Giorni della settimana">
          <Link href={`/diario?g=${addDays(mon, -1)}`} className="wk-nav" aria-label="Settimana precedente"><Icon name="back" size={18} /></Link>
          <div className="wk-days">
            {days.map((x) => {
              const has = weekActs.some((a) => a.day === x), fut = x > today;
              const label = `${fday(x, { weekday: "long", day: "numeric", month: "long" })}${has ? ", con attività" : ""}`;
              return fut
                ? <span key={x} className="wd fut" aria-label={label}><small aria-hidden="true">{fday(x, { weekday: "narrow" })}</small><b aria-hidden="true">{Number(x.slice(8))}</b><i aria-hidden="true" /></span>
                : <Link key={x} href={`/diario?g=${x}`} className="wd" aria-current={x === d ? "date" : undefined} aria-label={label} scroll={false}><small aria-hidden="true">{fday(x, { weekday: "narrow" })}</small><b aria-hidden="true">{Number(x.slice(8))}</b><i className={has ? "on" : undefined} aria-hidden="true" /></Link>;
            })}
          </div>
          {addDays(mon, 7) <= today
            ? <Link href={`/diario?g=${addDays(mon, 7) > today ? today : addDays(mon, 7)}`} className="wk-nav" aria-label="Settimana successiva"><Icon name="next" size={18} /></Link>
            : <span className="wk-nav off" aria-hidden="true"><Icon name="next" size={18} /></span>}
        </nav>
        {summary.length > 0 && <ul className="day-sum">{summary.map((s) => <li key={s}>{s}</li>)}</ul>}
      </Hero>

      <div className="grid g2">
        <Card title="Attività" icon="activity">
          {acts.length ? <div className="stack">{acts.map((a) => <ActCard key={a.id} a={a} path={th[a.id]} compact />)}</div>
            : <Empty inline icon="activity" title={d === today ? "Ancora nessuna attività oggi" : "Nessuna attività registrata"} />}
          {dayPlan.length > 0 && (
            <ul className="agenda" style={{ marginTop: 12 }} aria-label="In programma quel giorno">
              {dayPlan.map((p) => {
                const done = p.state === "completato" || !!p.completed_activity;
                return <li key={p.key} style={{ borderLeftColor: done ? "var(--good)" : d < today ? "var(--warn)" : "var(--line)" }}><div style={{ minWidth: 0 }}><div className="t">{p.title}</div><div className="note">Runna · {TYPE_LABEL[p.type] ?? p.type} · {done ? "fatta" : d < today ? "non fatta" : "in programma"}</div></div></li>;
              })}
            </ul>
          )}
        </Card>

        <Card title="Corpo e recupero" icon="heart">
          {body.length ? (
            <dl className="daymetrics">
              {body.map((b) => (
                <div key={b.l}><dt>{b.l}</dt><dd><Num v={b.v} unit={b.u || undefined} /><small>{[b.f, SOURCE_LABEL[b.s] ?? b.s].filter(Boolean).join(" · ")}</small></dd></div>
              ))}
            </dl>
          ) : <Empty inline icon="heart" title="Nessun dato del corpo per questo giorno" text="Arrivano da Garmin: se la sincronizzazione è ferma compariranno al ripristino." />}
        </Card>

        <Card title="Come stavi" icon="steps">
          {d === today
            ? <CheckIn feel={ck?.feel ?? null} context={(ck?.context ?? []) as Context[]} available weight={ck?.weight ?? null} lastWeight={lastW ? { day: lastW.day, value: Number(lastW.weight) } : null} />
            : ck && (ck.feel || ck.context.length || ck.weight)
              ? <ul className="signals">
                  {ck.feel ? <li><span className={`ic ${ck.feel <= 2 ? "warn" : "ok"}`} aria-hidden="true">{ck.feel}</span><span>{FEEL[ck.feel]}</span><span className="val">{ck.feel}/5</span></li> : null}
                  {ck.context.length ? <li><span className="ic na" aria-hidden="true">–</span><span>Contesto</span><span className="val">{ck.context.map((c) => CONTEXT_LABEL[c as Context]?.toLowerCase() ?? c).join(", ")}</span></li> : null}
                  {ck.weight ? <li><span className="ic na" aria-hidden="true">–</span><span>Peso</span><span className="val">{dec(ck.weight, 1)} kg</span></li> : null}
                </ul>
              : <p className="note">Nessuna risposta alla domanda del mattino per questo giorno.</p>}
        </Card>

        <details className="card fold" open={Object.keys(ck?.extra ?? {}).length > 0}>
          <summary><span className="card-h" style={{ margin: 0 }}><h2><Icon name="battery" size={18} />Energia, dolori, alimentazione</h2><span className="aside">facoltativo</span></span></summary>
          <div style={{ marginTop: 14 }}><DayExtra day={d} extra={ck?.extra ?? {}} /></div>
        </details>

        <Card title="La tua nota" icon="chat">
          <form action={saveNote} className="noteform" autoComplete="off">
            <input type="hidden" name="day" value={d} />
            <label htmlFor="note" className="sr">Nota del {fday(d, { day: "numeric", month: "long" })}</label>
            <textarea id="note" name="note" rows={4} maxLength={1000} defaultValue={ck?.note ?? ""} placeholder="Sensazioni, dolori, meteo, cosa ha funzionato…" />
            <AutoSave />
            <button type="submit" className="btn sm save-btn">Salva la nota</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
