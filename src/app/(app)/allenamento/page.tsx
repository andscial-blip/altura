import Link from "next/link";
import { Suspense } from "react";
import { periodActs, planned, zoneRows } from "@/lib/queries";
import { intensity, peak, weekChange, loadAdvice } from "@/lib/training";
import { addDays, monday } from "@/lib/dates";
import { day, dec, hm, int, todayLocal } from "@/lib/fmt";
import { StackBars } from "@/components/charts";
import { getSetting } from "@/lib/db";
import { END_KM, shoeState, type GearStore } from "@/lib/gear";
import { WeekBars } from "@/components/WeekBars";
import { Head, Legend } from "@/components/Head";
import { Icon } from "@/components/Icon";
import { RecurringRoutes } from "@/components/Routes";

export const dynamic = "force-dynamic";
const RUN = ["run", "trail_run", "treadmill"];
const TYPE_LABEL: Record<string, string> = { facile: "Facile", qualita: "Qualità", lungo: "Lungo", gara: "Gara", test: "Test", forza: "Forza" };
const KIND = (s: string) => (s === "run" || s === "treadmill" ? "strada" : s === "trail_run" ? "trail" : s === "hike" || s === "walk" ? "montagna" : "altro");
const KIND_LABEL: Record<string, string> = { strada: "Corsa", trail: "Trail", montagna: "Escursione", altro: "Altro" };
const KIND_COLOR: Record<string, string> = { strada: "var(--run)", trail: "var(--z3)", montagna: "var(--mnt)", altro: "var(--oth)" };

/** Allenamento: cosa ho fatto e cosa mi aspetta. Settimana, intensità, volume, percorsi ricorrenti. */
export default async function Page() {
  const today = todayLocal();
  const mon = monday(today);
  const from = addDays(mon, -7 * 11);
  const [acts, plan, zones] = await Promise.all([periodActs(from), planned(addDays(mon, -7), addDays(mon, 7 * 30)), zoneRows(addDays(mon, -7 * 3))]);

  const shoes = ((await getSetting<GearStore>("strava_gear"))?.shoes ?? []).filter((x) => x.last >= addDays(today, -120));
  // settimana in corso: sedute Runna e uscite registrate
  const week = plan.filter((p) => p.day >= mon && p.day <= addDays(mon, 6) && p.state !== "rimosso");
  const doneWeek = acts.filter((a) => a.day >= mon && a.day <= addDays(mon, 6));
  const runKm = doneWeek.filter((a) => RUN.includes(a.sport)).reduce((s, a) => s + a.dist, 0) / 1000;
  const todo = week.filter((p) => p.state === "programmato" && p.day >= today);
  const todoKm = todo.reduce((s, p) => s + Number(p.km ?? 0), 0);
  const missed = week.filter((p) => p.state === "programmato" && p.day < today);
  const curWeek = plan.find((p) => p.day >= today)?.week ?? null;
  const planWeeks = Math.max(0, ...plan.map((p) => p.week ?? 0));

  // intensità: ultime 4 settimane, una barra per settimana
  const zw = Array.from({ length: 4 }, (_, i) => addDays(mon, -7 * (3 - i)));
  const perWeek = zw.map((w) => ({ w, r: intensity(zones.filter((z) => z.day >= w && z.day < addDays(w, 7))) }));
  const all4 = intensity(zones);

  // volume: 12 settimane, ore per tipo; km di corsa per il confronto
  const weeks = Array.from({ length: 12 }, (_, i) => addDays(mon, 7 * (i - 11)));
  const kinds = ["strada", "trail", "montagna", "altro"].filter((k) => acts.some((a) => KIND(a.sport) === k));
  const stacks = kinds.map((k) => ({ name: KIND_LABEL[k], color: KIND_COLOR[k], values: weeks.map((w) => acts.filter((a) => KIND(a.sport) === k && a.day >= w && a.day < addDays(w, 7)).reduce((s, a) => s + a.time, 0) / 3600) }));
  const runWeeks = weeks.map((w) => acts.filter((a) => RUN.includes(a.sport) && a.day >= w && a.day < addDays(w, 7)).reduce((s, a) => s + a.dist, 0) / 1000);
  const wc = weekChange(runWeeks.slice(0, -1));          // ultima settimana completa contro le 4 prima

  // controllo picchi sul prossimo lungo
  const runs = acts.filter((a) => RUN.includes(a.sport)).map((a) => ({ day: a.day, dist: a.dist }));
  const nextLong = plan.find((p) => p.state === "programmato" && p.day >= today && p.km && Number(p.km) >= 10);
  const pk = nextLong ? peak(runs, nextLong.day, Number(nextLong.km) * 1000) : null;

  // carico: stessa regola del Coach (settimana prevista oltre il +30% sulla media delle 4 precedenti)
  const prev4 = runWeeks.slice(-5, -1);
  const avg4 = prev4.filter((x) => x > 0).length >= 3 ? prev4.reduce((a, b) => a + b, 0) / 4 : null;
  const todayPlan = week.find((p) => p.day === today && p.state === "programmato" && !doneWeek.some((a) => a.day === today && RUN.includes(a.sport)));
  const la = loadAdvice({ doneKm: runKm, plannedKm: todoKm, avg4, todayKm: todayPlan?.km ? Number(todayPlan.km) : null });
  const loadPct = la.pct, heavy = la.heavy;
  const issues = [heavy ? "carico" : null, all4 && !all4.ok ? "intensità" : null, pk?.warn ? "lungo" : null, missed.length ? "sedute saltate" : null].filter(Boolean);
  const level = issues.length === 0 ? "verde" : "giallo";
  const title = issues.length === 0
    ? `Settimana in linea: ${dec(runKm, 1)} km fatti${todoKm ? `, ${dec(todoKm, 1)} ancora in programma` : ""}.`
    : pk?.warn ? `Attenzione al lungo: +${int(pk.pct)}% sulla corsa più lunga del mese.` : all4 && !all4.ok ? `Molta intensità: ${int(all4.easy * 100)}% del tempo facile (riferimento circa 80%). Rallenta i facili.` : `${missed.length} ${missed.length === 1 ? "seduta saltata" : "sedute saltate"} questa settimana.`;

  return (
    <div className="stack-l">
      <Head back={{ href: "/v3/piano", label: "Piano" }} title="Dodici settimane di attività"
        sub={wc ? `La settimana scorsa ${dec(wc.cur, 0)} km di corsa, ${Math.abs(wc.pct) < 1 ? "in linea con" : `il ${int(Math.abs(wc.pct))}% ${wc.pct >= 0 ? "sopra" : "sotto"}`} la media delle quattro prima. Più giù le scarpe e i percorsi che ripeti.` : "Ore di attività per settimana, le scarpe e i percorsi che ripeti."} />

      <div className="card foldlist">
        <details className="card more" open>
          <summary>Ore di attività, ultime 12 settimane <Icon name="next" size={16} /></summary>
        <StackBars cats={weeks} stacks={stacks} fmt={(v) => dec(v, 1)} unit="h" height={140} label="Ore di attività per settimana e per tipo" catLabel={(w) => day(w, { day: "numeric", month: "short" })} highlight={11} />
        <Legend items={stacks.map((s) => ({ label: s.name, color: s.color }))} />
                <p className="note" style={{ marginTop: 6 }}>Ore di attività per settimana, divise per tipo. La montagna conta a tempo, non nei km di corsa.</p>
        </details>
        {shoes.length > 0 && (
          <details className="card more">
            <summary>Scarpe <Icon name="next" size={16} /></summary>
          <ul className="shoes">
            {shoes.map((x) => { const st = shoeState(x.km); return (
              <li key={x.id}>
                <div className="row between"><b>{x.name}</b><span className={`badge ${st.level === "ok" ? "ok" : st.level === "warn" ? "warn" : "bad"}`}>{st.text}</span></div>
                <div className="shoebar" role="img" aria-label={`${int(x.km)} km su ${END_KM}`}><i className={st.level} style={{ width: `${st.pct}%` }} /></div>
                <p className="note"><span className="mono">{int(x.km)} km</span> · ultimo uso {day(x.last, { day: "numeric", month: "short" })}</p>
              </li>
            ); })}
          </ul>
                    <p className="note" style={{ marginTop: 8 }}>Km totali che Strava attribuisce a ogni scarpa. Riferimento prudente per scarpe da strada: da 600 km l&apos;ammortizzazione cala, verso gli 800 km conviene cambiarle.</p>
          </details>
        )}
        <details className="card more">
          <summary>Percorsi ricorrenti <Icon name="next" size={16} /></summary>
          <Suspense fallback={<div className="skel" style={{ height: 160 }} aria-label="Caricamento dei percorsi" />}>
            <RecurringRoutes />
          </Suspense>
        </details>
      </div>

      <nav className="subnav" aria-label="Altro dell'allenamento">
        <Link href="/attivita"><Icon name="activity" size={18} /><span>Tutte le attività<small>elenco, ricerca, filtri</small></span></Link>
        <Link href="/piano"><Icon name="calendar" size={18} /><span>Calendario Runna<small>5 settimane e oltre</small></span></Link>
        <Link href="/mappa"><Icon name="map" size={18} /><span>Mappa<small>dove ti alleni</small></span></Link>
      </nav>
    </div>
  );
}
