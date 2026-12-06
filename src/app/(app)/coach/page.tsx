import Link from "next/link";
import { periodActs, planned, syncHealth, zoneRows } from "@/lib/queries";
import { bodyData } from "@/lib/body-server";
import { progressData } from "@/lib/progress-server";
import { coach } from "@/lib/coach";
import { weekSummary } from "@/lib/analysis";
import { syncAlerts } from "@/lib/sync-health";
import { intensity, loadAdvice, peak } from "@/lib/training";
import { addDays, daysBetween, monday } from "@/lib/dates";
import { day as fday, dec, hm, int, todayLocal } from "@/lib/fmt";
import { Hero, Info, Num } from "@/components/Head";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coach · Altura" };
const RUN = ["run", "trail_run", "treadmill"];
const QICON: Record<string, string> = { recupero: "heart", carico: "load", intensita: "quality", tendenza: "trend", obiettivo: "target", prossimi: "calendar" };

/** Coach: cosa dovrei fare? Sei domande, risposte a regole costruite sui dati di oggi, ognuna con i dati su cui si basa. */
export default async function Page() {
  const today = todayLocal();
  const mon = monday(today);
  const [body, prog, acts, plan, zones, health] = await Promise.all([
    bodyData(today), progressData(today), periodActs(addDays(mon, -35)), planned(addDays(mon, -7), addDays(today, 14)), zoneRows(addDays(mon, -21)), syncHealth(),
  ]);
  const runs = acts.filter((a) => RUN.includes(a.sport));
  const kmIn = (from: string, to: string) => runs.filter((a) => a.day >= from && a.day < to).reduce((s, a) => s + a.dist, 0) / 1000;
  const prev = [4, 3, 2, 1].map((i) => kmIn(addDays(mon, -7 * i), addDays(mon, -7 * (i - 1))));
  const avg4 = prev.filter((x) => x > 0).length >= 3 ? prev.reduce((a, b) => a + b, 0) / 4 : null;
  const doneToday = runs.some((a) => a.day === today);
  const todo = plan.filter((p) => p.state === "programmato" && p.day >= today && p.day <= addDays(mon, 6) && !(p.day === today && doneToday));
  const nextLong = plan.find((p) => p.state === "programmato" && p.day >= today && p.km && Number(p.km) >= 10 && p.day <= addDays(today, 7));
  const pk = nextLong ? peak(runs.map((a) => ({ day: a.day, dist: a.dist })), nextLong.day, Number(nextLong.km) * 1000) : null;
  const iz = intensity(zones);
  const g = prog.goal, fc = prog.goalFc;
  const todayPlan = plan.find((p) => p.day === today && p.state === "programmato" && !doneToday);
  const la = loadAdvice({ doneKm: kmIn(mon, addDays(mon, 7)), plannedKm: todo.reduce((s, p) => s + Number(p.km ?? 0), 0), avg4, todayKm: todayPlan?.km ? Number(todayPlan.km) : null });
  const answers = coach({
    readiness: body.r, staleSources: syncAlerts(health).map((a) => a.label),
    week: { doneKm: kmIn(mon, addDays(mon, 7)), plannedKm: todo.reduce((s, p) => s + Number(p.km ?? 0), 0), avg4, lastFull: null, advice: la.text },
    peak: pk && nextLong ? { title: nextLong.title, pct: pk.pct, warn: pk.warn } : null,
    intensity: iz ? { easy: iz.easy, ok: iz.ok } : null,
    trend: prog.trend && prog.trendPct !== null ? { dir: prog.trend as "su" | "giu" | "stabile", pct: prog.trendPct } : null,
    goal: g ? { name: g.name, days: g.daysLeft, target: g.target, estimate: fc ? Math.round(fc.s / 10) * 10 : null, lo: fc?.lo ?? null, hi: fc?.hi ?? null, confidence: fc?.confidence ?? null, anchorAgeDays: fc?.ageDays ?? null } : null,
    test: prog.nextTest ? { name: prog.nextTest.name, days: daysBetween(today, prog.nextTest.date) } : null,
    next: plan.filter((p) => p.state === "programmato" && p.day >= today && !(p.day === today && doneToday)).slice(0, 4).map((p) => ({ day: p.day, title: `${p.title} (${fday(p.day, { weekday: "short", day: "numeric" })})`, hard: ["qualita", "test", "gara"].includes(p.type) })),
  });

  // sintesi della settimana scorsa (lunedì–domenica)
  const w0 = addDays(mon, -7), w1 = addDays(mon, -1), p0 = addDays(mon, -14);
  const lw = runs.filter((a) => a.day >= w0 && a.day <= w1);
  const lwPlan = plan.filter((p) => p.day >= w0 && p.day <= w1 && p.state !== "rimosso");
  const lwZones = intensity(zones.filter((z) => z.day >= w0 && z.day <= w1));
  const avgOf = (m: string, a: string, b: string) => { const v = body.ser(m).filter((p) => p.day >= a && p.day <= b).map((p) => p.value); return v.length >= 3 ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  const sl = avgOf("sleep_s", w0, w1);
  const summary = weekSummary({
    km: lw.reduce((s, a) => s + a.dist, 0) / 1000, avg4: (() => { const v = [5, 4, 3, 2].map((i) => kmIn(addDays(mon, -7 * i), addDays(mon, -7 * (i - 1)))); return v.filter((x) => x > 0).length >= 3 ? v.reduce((a, b) => a + b, 0) / 4 : null; })(),
    runs: lw.length, hours: lw.reduce((s, a) => s + a.time, 0) / 3600, longest: lw.reduce((m, a) => Math.max(m, a.dist), 0) / 1000,
    planned: lwPlan.length, done: lwPlan.filter((p) => p.state === "completato" || p.completed_activity).length, easyPct: lwZones?.easy ?? null,
    rhr: avgOf("resting_hr", w0, w1), rhrPrev: avgOf("resting_hr", p0, addDays(w0, -1)), hrv: avgOf("hrv_night", w0, w1), hrvPrev: avgOf("hrv_night", p0, addDays(w0, -1)), sleepH: sl === null ? null : sl / 3600,
  });

  const first = answers.find((a) => a.key === "carico") ?? answers[0];
  const firstTitle = first.key !== "carico" ? first.q : first.level === "giallo" ? "Stai caricando troppo" : first.level === "verde" ? "Carico sotto controllo" : "Servono più dati";
  const rest = answers.filter((a) => a !== first);
  const lwKm = lw.reduce((x, a) => x + a.dist, 0) / 1000, lwDone = lwPlan.filter((p) => p.state === "completato" || p.completed_activity).length;
  const rhrW = avgOf("resting_hr", w0, w1);
  const tiles: { l: string; v: string; u?: string }[] = [
    { l: "Km di corsa", v: dec(lwKm, 1) }, { l: "Corse", v: String(lw.length) }, { l: "Piano", v: lwPlan.length ? `${lwDone}/${lwPlan.length}` : "–" },
    { l: "Tempo facile", v: lwZones ? int(lwZones.easy * 100) : "–", u: lwZones ? "%" : undefined }, { l: "Battito a riposo", v: rhrW === null ? "–" : int(rhrW), u: rhrW === null ? undefined : "bpm" }, { l: "Sonno medio", v: sl === null ? "–" : hm(sl) },
  ];

  return (
    <div className="stack-l">
      <Hero icon="compass" level={first.level} eyebrow="Coach · il carico di questa settimana" title={firstTitle} sub={first.a}>
        {first.why.length > 0 && <details className="why" style={{ marginTop: 12 }}><summary>Da cosa dipende <Icon name="down" size={14} /></summary><ul className="plain">{first.why.map((w) => <li key={w}>{w}</li>)}</ul></details>}
      </Hero>
      <section className="card qalist" aria-label="Le altre domande">
        {rest.map((a) => (
          <details key={a.key} className="qa" data-level={a.level}>
            <summary>
              <span className="qi" aria-hidden="true"><Icon name={QICON[a.key] ?? "chat"} size={20} /></span>
              <span className="qt"><span className="q">{a.q}</span><span className="a">{a.a}</span></span>
              <Icon name="down" size={16} />
            </summary>
            <div className="qd">
              {a.why.length > 0 && <ul>{a.why.map((w) => <li key={w}>{w}</li>)}</ul>}
              {a.href && <Link href={a.href.url} className="more">{a.href.label}<Icon name="next" size={16} /></Link>}
            </div>
          </details>
        ))}
      </section>
      <section className="card weeksum" aria-labelledby="ws-h">
        <p className="eyebrow">{fday(w0, { day: "numeric", month: "short" })} – {fday(w1, { day: "numeric", month: "short" })}</p>
        <h2 id="ws-h" className="q">La settimana scorsa</h2>
        <div className="tiles">{tiles.map((t) => <div key={t.l}><span className="l">{t.l}</span><span className="v"><Num v={t.v} unit={t.u} /></span></div>)}</div>
        <details className="why"><summary>In parole</summary><ul>{summary.map((x) => <li key={x}>{x}</li>)}</ul></details>
      </section>
      <div className="row between"><p className="note" style={{ flex: 1, minWidth: 0 }}>Regole fisse sui tuoi dati, non un modello di intelligenza artificiale: quando un dato manca lo dice.</p><Info title="Come funziona il coach"><p>Questa prima versione usa regole fisse sui tuoi dati (recupero, carico, intensità, tendenza, obiettivo, piano Runna): non è un modello di intelligenza artificiale e non inventa valori. Quando un dato manca lo dice.</p><p>Non è un parere medico: con febbre, dolore al petto, palpitazioni o svenimenti non allenarti e senti un medico.</p></Info></div>
      <p className="note">Per una domanda libera sui tuoi dati: <Link href="/chiedi">chiedi a Claude</Link>, che legge il database di Altura dal tuo account.</p>
    </div>
  );
}
