import Link from "next/link";
import { periodActs, planned, syncHealth, zoneRows } from "@/lib/queries";
import { bodyData } from "@/lib/body-server";
import { progressData } from "@/lib/progress-server";
import { coach } from "@/lib/coach";
import { syncAlerts } from "@/lib/sync-health";
import { intensity, peak } from "@/lib/training";
import { addDays, daysBetween, monday } from "@/lib/dates";
import { day as fday, todayLocal } from "@/lib/fmt";
import { Head, Info, Verdict } from "@/components/Head";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coach · Altura" };
const RUN = ["run", "trail_run", "treadmill"];

/** Coach: cosa dovrei fare? Sei domande, risposte a regole costruite sui dati di oggi, ognuna con i dati su cui si basa. */
export default async function Page() {
  const today = todayLocal();
  const mon = monday(today);
  const [body, prog, acts, plan, zones, health] = await Promise.all([
    bodyData(today), progressData(today), periodActs(addDays(mon, -28)), planned(today, addDays(today, 14)), zoneRows(addDays(mon, -21)), syncHealth(),
  ]);
  const runs = acts.filter((a) => RUN.includes(a.sport));
  const kmIn = (from: string, to: string) => runs.filter((a) => a.day >= from && a.day < to).reduce((s, a) => s + a.dist, 0) / 1000;
  const prev = [4, 3, 2, 1].map((i) => kmIn(addDays(mon, -7 * i), addDays(mon, -7 * (i - 1))));
  const avg4 = prev.filter((x) => x > 0).length >= 3 ? prev.reduce((a, b) => a + b, 0) / 4 : null;
  const doneToday = runs.some((a) => a.day === today);
  const todo = plan.filter((p) => p.state === "programmato" && p.day <= addDays(mon, 6) && !(p.day === today && doneToday));
  const nextLong = plan.find((p) => p.state === "programmato" && p.km && Number(p.km) >= 10 && p.day <= addDays(today, 7));
  const pk = nextLong ? peak(runs.map((a) => ({ day: a.day, dist: a.dist })), nextLong.day, Number(nextLong.km) * 1000) : null;
  const iz = intensity(zones);
  const g = prog.goal, fc = prog.goalFc;
  const answers = coach({
    readiness: body.r, staleSources: syncAlerts(health).map((a) => a.label),
    week: { doneKm: kmIn(mon, addDays(mon, 7)), plannedKm: todo.reduce((s, p) => s + Number(p.km ?? 0), 0), avg4, lastFull: null },
    peak: pk && nextLong ? { title: nextLong.title, pct: pk.pct, warn: pk.warn } : null,
    intensity: iz ? { easy: iz.easy, ok: iz.ok } : null,
    trend: prog.trend && prog.trendPct !== null ? { dir: prog.trend as "su" | "giu" | "stabile", pct: prog.trendPct } : null,
    goal: g ? { name: g.name, days: g.daysLeft, target: g.target, estimate: fc?.s ?? null, lo: fc?.lo ?? null, hi: fc?.hi ?? null, confidence: fc?.confidence ?? null, anchorAgeDays: fc?.ageDays ?? null } : null,
    test: prog.nextTest ? { name: prog.nextTest.name, days: daysBetween(today, prog.nextTest.date) } : null,
    next: plan.filter((p) => p.state === "programmato" && !(p.day === today && doneToday)).slice(0, 4).map((p) => ({ day: p.day, title: `${p.title} (${fday(p.day, { weekday: "short", day: "numeric" })})`, hard: ["qualita", "test", "gara"].includes(p.type) })),
  });

  return (
    <div className="stack-l">
      <Head icon="chat" title="Coach" sub="Sei domande, risposte costruite sui tuoi dati di oggi. Ogni risposta mostra da cosa dipende."
        acts={<Info title="Come funziona il coach"><p>Questa prima versione usa regole fisse sui tuoi dati (recupero, carico, intensità, tendenza, obiettivo, piano Runna): non è un modello di intelligenza artificiale e non inventa valori. Quando un dato manca lo dice.</p><p>Non è un parere medico: con febbre, dolore al petto, palpitazioni o svenimenti non allenarti e senti un medico.</p></Info>} />
      <div className="coach">
        {answers.map((a) => (
          <section key={a.key} className="card qa" aria-labelledby={`q-${a.key}`}>
            <h2 id={`q-${a.key}`} className="q">{a.q}</h2>
            <Verdict level={a.level}>{a.a}</Verdict>
            {a.why.length > 0 && <details className="why"><summary>Da cosa dipende</summary><ul>{a.why.map((w) => <li key={w}>{w}</li>)}</ul></details>}
            {a.href && <Link href={a.href.url} className="more">{a.href.label}<Icon name="next" size={16} /></Link>}
          </section>
        ))}
      </div>
      <p className="note">Per una domanda libera sui tuoi dati: <Link href="/chiedi">chiedi a Claude</Link>, che legge il database di Altura dal tuo account.</p>
    </div>
  );
}
