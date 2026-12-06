import Link from "next/link";
import { periodActs, planned, syncHealth } from "@/lib/queries";
import { syncAlerts } from "@/lib/sync-health";
import { bodyData } from "@/lib/body-server";
import { progressData } from "@/lib/progress-server";
import { getSetting } from "@/lib/db";
import { loadAdvice } from "@/lib/training";
import { applyCut, blocks, shortTitle, type Step } from "@/lib/workout";
import { addDays, daysBetween, monday } from "@/lib/dates";
import { day, dec, dur, hm, int, todayLocal } from "@/lib/fmt";
import { V3Top } from "@/components/v3/Nav";
import { V3Sync } from "@/components/v3/Sync";
import { Gradoni } from "@/components/v3/Gradoni";
import { saveCheckin } from "../../(app)/actions";
import { chooseKm } from "./actions";

export const dynamic = "force-dynamic";
const RUN = ["run", "trail_run", "treadmill"];
const STATO: Record<string, string> = { verde: "Via libera", giallo: "Prudenza", rosso: "Recupero", na: "In attesa dei dati" };
const km1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : dec(v, 1));
const Fr = () => <svg className="fr" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 4l5 5-5 5" /></svg>;

/** Oggi: una frase che dice cosa fare, la seduta come protagonista, poi come stai e la gara in una riga. */
export default async function Oggi() {
  const today = todayLocal(), mon = monday(today);
  const [body, plan, acts, prog, health, choice] = await Promise.all([
    bodyData(today), planned(today, addDays(today, 200)), periodActs(addDays(today, -35)), progressData(today), syncHealth(),
    getSetting<{ day: string; km: number | null }>("today_choice"),
  ]);
  const { r } = body;
  const staleG = syncAlerts(health).find((a) => a.source === "garmin") ?? null;

  const doneToday = acts.filter((a) => a.day === today && RUN.includes(a.sport));
  const todays = doneToday.length ? null : plan.find((p) => p.day === today && p.state === "programmato") ?? null;
  const todayKm = todays?.km ? Number(todays.km) : null;

  // carico della settimana: stessa regola e stessa funzione del resto dell'app
  const kmIn = (from: string, to: string) => acts.filter((a) => RUN.includes(a.sport) && a.day >= from && a.day < to).reduce((x, a) => x + a.dist, 0) / 1000;
  const weekDone = kmIn(mon, addDays(mon, 7));
  const weekPlan = plan.filter((p) => p.state === "programmato" && p.day >= today && p.day <= addDays(mon, 6) && !(p.day === today && doneToday.length)).reduce((x, p) => x + Number(p.km ?? 0), 0);
  const prev4 = [4, 3, 2, 1].map((k) => kmIn(addDays(mon, -7 * k), addDays(mon, -7 * (k - 1))));
  const avg4 = prev4.filter((x) => x > 0).length >= 3 ? prev4.reduce((a, b) => a + b, 0) / 4 : null;
  const la = loadAdvice({ doneKm: weekDone, plannedKm: weekPlan, avg4, todayKm });
  const cut = r.level === "rosso" ? null : la.cutTo;                      // con giudizio rosso il consiglio è recuperare, non accorciare
  const chosen = choice && choice.day === today && choice.km ? choice.km : null;
  const doKm = chosen ?? cut ?? todayKm;
  const level = r.level === "verde" && cut ? "giallo" : r.level;

  const name = todays ? shortTitle(todays.type, todayKm, todays.title) : null;
  const headline = !todays ? (doneToday.length ? "Fatto per oggi." : r.level === "rosso" ? "Oggi riposo." : "Giorno di riposo.")
    : r.level === "rosso" ? "Oggi recupera."
    : chosen && todayKm && chosen < todayKm ? `${name}. Oggi ne fai ${km1(chosen)}.`
    : cut && !chosen ? `${name}. Fermati a ${km1(cut)}.`
    : level === "giallo" ? `${name}, senza forzare.` : `${name}.`;

  const sleepWarn = r.signals.find((s) => s.key === "sleep")?.state === "warn";
  const why: string[] = [];
  if (todays && cut && avg4 && la.pct !== null) why.push(`Con la seduta intera la settimana arriva a ${dec(weekDone + weekPlan, 1)} km, il ${int(la.pct)}% sopra la tua media di ${int(avg4)}.${sleepWarn ? " E stanotte hai dormito poco." : ""}`);
  else if (r.level === "rosso") why.push(`${r.title} ${r.advice}`);
  else if (doneToday.length) why.push(`${doneToday.map((a) => `${dec(a.dist / 1000, 1)} km in ${hm(a.time)}`).join(" e ")}. ${r.title}`);
  else why.push(r.title);
  if (staleG) why.push(`Garmin è fermo${staleG.since ? ` dal ${staleG.since}` : ""}: il recupero è su dati vecchi.`);

  const steps = ((todays?.structure as { steps?: Step[] } | null)?.steps ?? []) as Step[];
  const bs = todays ? applyCut(steps.length ? blocks(steps) : todayKm ? [{ km: todayKm, level: 0 as const, label: "facile" }] : [], chosen && todayKm && chosen < todayKm ? chosen : chosen ? null : cut) : [];
  const weekClose = weekDone + weekPlan - (todayKm ?? 0) + (doKm ?? 0);

  const warn = r.signals.filter((s) => s.state === "warn" && s.key !== "feel"), ok = r.signals.filter((s) => s.state === "ok" && s.key !== "feel" && s.value);
  const feel = body.checkin?.feel ?? null;
  const g = prog.goal, fc = prog.goalFc;

  return (
    <>
      <V3Top />
      <V3Sync />
      <div className="pad">
        <p className="data">{day(today, { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase())}</p>
        <p className={`stato ${level}`}>{STATO[level]}</p>
        <h1>{headline}</h1>
        <p className="perche">{why.join(" ")}</p>
      </div>

      {todays && bs.length > 0 && (
        <section className="campo" aria-label="La seduta di oggi">
          <h2>La seduta di oggi{todays.duration_min_s && !cut ? `, ${hm(todays.duration_min_s)}–${hm(todays.duration_max_s)}` : ""}</h2>
          <Gradoni blocks={bs} />
          {cut && !chosen && todayKm ? (
            <form action={chooseKm} className="centro">
              <button className="bottone" name="km" value={cut}>Faccio {km1(cut)} km</button>
              <p className="poi">Così la settimana chiude a {dec(weekDone + weekPlan - todayKm + cut, 1)} km.</p>
              <button className="testuale" name="km" value={todayKm}>Tengo i {km1(todayKm)}</button>
            </form>
          ) : chosen && cut ? (
            <form action={chooseKm} className="centro">
              <p className="poi">Hai scelto {km1(chosen)} km: la settimana chiude a {dec(weekClose, 1)} km.</p>
              <button className="testuale" name="annulla" value="1">Cambia</button>
            </form>
          ) : null}
        </section>
      )}
      {doneToday.length > 0 && (
        <section className="campo" aria-label="L'uscita di oggi">
          <h2>L&apos;uscita di oggi</h2>
          {doneToday.map((a) => (
            <Link key={a.id} href={`/attivita/${a.id}`} className="fatto">
              <div><p style={{ fontWeight: 650 }}>{a.name ?? "Corsa"}</p><p className="d">{hm(a.time)}{a.hr ? `, ${int(a.hr)} bpm medi` : ""}</p></div>
              <p className="v num">{dec(a.dist / 1000, 1)}<span className="u">km</span></p>
            </Link>
          ))}
        </section>
      )}

      <section className="sez">
        <h2>Come stai</h2>
        {warn.map((s) => (
          <div key={s.key} className="segnale"><div><p className="t">{s.label}</p><p className="d">{s.text.replace(/^./, (c) => c.toUpperCase())}</p></div>{s.value && <p className="v num">{s.value}</p>}</div>
        ))}
        {ok.length > 0 && <p className="norma">{ok.map((s, i) => <span key={s.key}>{i > 0 ? (i === ok.length - 1 ? " e " : ", ") : ""}{i === 0 ? s.label : s.label.toLowerCase()} <b>{s.value}</b></span>)}: nella norma.</p>}
        {warn.length === 0 && ok.length === 0 && <p className="norma">I dati di stanotte non sono ancora arrivati.</p>}
      </section>

      {body.checkinAvailable && (
        <form action={saveCheckin} className="senti">
          <p>E tu, come ti senti?</p>
          <div className="scala">{[1, 2, 3, 4, 5].map((n) => <button key={n} name="feel" value={n} aria-pressed={feel === n} aria-label={`${n} su 5`} className="num">{n}</button>)}</div>
          <div className="scala-l"><span>a pezzi</span><span>in forma</span></div>
        </form>
      )}

      {g && (
        <section className="sez unita">
          <Link href="/gara" className="riga">
            <div><p className="t">{g.name.replace(/ half marathon| mezza maratona/i, "")} tra {daysBetween(today, g.date)} giorni</p><p className="d">{fc ? `Oggi vali ${dur(Math.round(fc.s / 10) * 10)}` : "Serve un test per stimare il tempo"}</p></div><span /><Fr />
          </Link>
        </section>
      )}
    </>
  );
}
