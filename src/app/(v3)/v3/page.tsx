import Link from "next/link";
import { periodActs, planned, syncHealth } from "@/lib/queries";
import { syncAlerts } from "@/lib/sync-health";
import { bodyData } from "@/lib/body-server";
import { progressData } from "@/lib/progress-server";
import { getSetting } from "@/lib/db";
import { RUN, weekState } from "@/lib/week";
import { peak } from "@/lib/training";
import { applyCut, blocks, shortTitle, type Step } from "@/lib/workout";
import { addDays, daysBetween } from "@/lib/dates";
import { day, dec, dur, hm, int, todayLocal } from "@/lib/fmt";
import { V3Top } from "@/components/v3/Nav";
import { V3Sync } from "@/components/v3/Sync";
import { Gradoni } from "@/components/v3/Gradoni";
import { Polso, PolsoExtra } from "@/components/v3/Polso";
import { Sette } from "@/components/v3/Sette";
import { saveCheckin } from "../../(app)/actions";
import { chooseKm } from "./actions";

export const dynamic = "force-dynamic";
const STATO: Record<string, string> = { verde: "Via libera", giallo: "Prudenza", rosso: "Recupero", na: "In attesa dei dati" };
const km1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : dec(v, 1));
const Fr = () => <svg className="fr" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 4l5 5-5 5" /></svg>;

/** Oggi: una frase che dice cosa fare, la seduta come protagonista, poi come stai e la gara in una riga. */
export default async function Oggi() {
  const today = todayLocal();
  const [body, plan, acts, prog, health, choice] = await Promise.all([
    bodyData(today), planned(today, addDays(today, 200)), periodActs(addDays(today, -35)), progressData(today), syncHealth(),
    getSetting<{ day: string; km: number | null }>("today_choice"),
  ]);
  const { r } = body;
  const staleG = syncAlerts(health).find((a) => a.source === "garmin") ?? null;

  // carico della settimana: stessa regola e stessa funzione del resto dell'app
  const { doneToday, todays, todayKm, done: weekDone, todo: weekPlan, avg4, la, pk: wpk } = weekState(today, acts, plan);
  const cut = r.level === "rosso" ? null : la.cutTo;                      // con giudizio rosso il consiglio è recuperare, non accorciare
  const chosen = choice && choice.day === today && choice.km ? choice.km : null;
  const doKm = chosen ?? cut ?? todayKm;
  const kept = r.level !== "rosso" && la.heavy && la.keep && !!todays;   // settimana pesante, ma la seduta chiave resta intera
  const level = r.level === "verde" && (cut || kept) ? "giallo" : r.level;

  const name = todays ? shortTitle(todays.type, todayKm, todays.title) : null;
  const headline = !todays ? (doneToday.length ? `${km1(doneToday.reduce((x, a) => x + a.dist, 0) / 1000)} km fatti oggi.` : r.level === "rosso" ? "Oggi riposo." : "Giorno di riposo.")
    : r.level === "rosso" ? "Oggi recupera."
    : chosen && todayKm && chosen < todayKm ? `${name}. Oggi ne fai ${km1(chosen)}.`
    : cut && !chosen ? `${name}. Fermati a ${km1(cut)}.`
    : level === "giallo" ? `${name}, senza forzare.` : `${name}.`;

  const sleepWarn = !staleG && r.signals.find((s) => s.key === "sleep")?.state === "warn";   // con Garmin fermo il sonno non è di stanotte: non entra nel motivo
  const why: string[] = [];
  if (todays && cut && avg4 && la.pct !== null) why.push(`Con la seduta intera la settimana arriva a ${dec(weekDone + weekPlan, 1)} km, il ${int(la.pct)}% sopra la tua media di ${int(avg4)}.${sleepWarn ? " E stanotte hai dormito poco." : ""}`);
  else if (kept && avg4 && la.pct !== null) why.push(`Con questa seduta la settimana arriva a ${dec(weekDone + weekPlan, 1)} km, il ${int(la.pct)}% sopra la tua media di ${int(avg4)}. ${todays!.type === "lungo" ? `Il lungo resta intero: è la seduta chiave e ${wpk && wpk.pct > 0 ? "supera di poco" : "non supera"} la tua corsa più lunga del mese` : "La seduta di qualità resta com'è"}; accorcia i facili dei prossimi giorni.`);
  else if (r.level === "rosso") why.push(`${r.title} ${r.advice}`);
  else if (doneToday.length) why.push(`${weekPlan > 0 ? `La settimana è a ${dec(weekDone, 1)} km, ne restano ${km1(weekPlan)}` : `La settimana chiude a ${dec(weekDone, 1)} km`}${avg4 && weekPlan === 0 ? `, ${Math.abs(weekDone / avg4 - 1) < 0.02 ? "in linea con la" : `il ${int(Math.abs((weekDone / avg4 - 1) * 100))}% ${weekDone >= avg4 ? "sopra" : "sotto"} la`} tua media` : ""}.`);
  else why.push(r.title);
  // picco: la seduta di oggi contro la corsa più lunga dei 30 giorni prima
  const pk = todays && doKm && r.level !== "rosso" ? peak(acts.filter((a) => RUN.includes(a.sport)).map((a) => ({ day: a.day, dist: a.dist })), today, doKm * 1000) : null;
  if (pk?.warn) why.push(`È il ${int(pk.pct)}% oltre la tua corsa più lunga dell'ultimo mese (${km1(pk.longest / 1000)} km): parti piano.`);

  const steps = ((todays?.structure as { steps?: Step[] } | null)?.steps ?? []) as Step[];
  const bs = todays ? applyCut(steps.length ? blocks(steps) : todayKm ? [{ km: todayKm, level: 0 as const, label: "facile" }] : [], chosen && todayKm && chosen < todayKm ? chosen : chosen ? null : cut) : [];
  const weekClose = weekDone + weekPlan - (todayKm ?? 0) + (doKm ?? 0);

  const warn = r.signals.filter((s) => s.state === "warn" && s.key !== "feel"), ok = r.signals.filter((s) => s.state === "ok" && s.key !== "feel" && s.value);
  const feel = body.checkin?.feel ?? null;
  const g = prog.goal, fc = prog.goalFc;

  // l'ultima corsa di distanza simile (±15%), per avere un termine di paragone accanto alla seduta
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
  const nomeSeduta = todays ? ({ facile: "Corsa facile", lungo: "Lungo", recupero: "Corsa di recupero" } as Record<string, string>)[todays.type] ?? (bs[0]?.label ? bs[0].label.replace(/^./, (c) => c.toUpperCase()) : "Seduta") : "";
  const simile = todayKm ? [...acts].reverse().find((a) => RUN.includes(a.sport) && a.day < today && a.time > 0 && Math.abs(a.dist / 1000 - todayKm) <= todayKm * 0.15) ?? null : null;
  // la settimana giorno per giorno: fatto (corsa e altro) e ancora in programma
  const mon = (() => { const d = new Date(today + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); })();
  const sette = Array.from({ length: 7 }, (_, i) => addDays(mon, i)).map((d) => {
    const a = acts.filter((x) => x.day === d);
    return { d, letter: day(d, { weekday: "short" }).replace(".", ""), run: a.filter((x) => RUN.includes(x.sport)).reduce((s, x) => s + x.dist, 0) / 1000, other: a.filter((x) => !RUN.includes(x.sport)).reduce((s, x) => s + x.dist, 0) / 1000,
      plan: d >= today ? plan.filter((p) => p.day === d && p.state === "programmato").reduce((s, p) => s + Number(p.km ?? 0), 0) : 0 };
  });
  const raceTile = fc && g ? { time: dur(Math.round(fc.s / 10) * 10), days: daysBetween(today, g.date), name: g.name.replace(/ half marathon| mezza maratona/i, "") } : null;

  return (
    <>
      <V3Top />
      <V3Sync />
      <div className="pad">
        <p className="data">{day(today, { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase())}</p>
        <p className={`stato ${level}`}>{STATO[level]}</p>
        <h1>{headline}</h1>
        <p className="perche">{why.join(" ")}</p>
        {staleG && <Link href="/impostazioni" className="avviso"><span>Garmin è fermo{staleG.since ? ` dal ${staleG.since}` : ""}: sonno, variabilità e battito qui sotto non sono di stanotte.</span><b>Controlla il collegamento</b></Link>}
      </div>
      <div className="colonne"><div className="ca">

      {todays && bs.length > 0 && (
        <section className="campo" aria-label="La seduta di oggi">
          <h2>La seduta di oggi</h2>
          {bs.length === 1 && !bs[0].cut
            ? <p className="unica"><span>{nomeSeduta}</span><b className="num">{km1(bs[0].km)}<i>km</i></b></p>
            : <Gradoni blocks={bs} />}
          <dl className="fatti">
            {bs.length === 1 && !bs[0].cut ? null : <div><dt>Distanza</dt><dd className="num">{km1(doKm ?? todayKm ?? 0)}<span>km</span></dd></div>}
            {todays.duration_min_s && !cut ? <div><dt>Durata</dt><dd className="num">{Math.round(todays.duration_min_s / 60)}–{Math.round((todays.duration_max_s ?? todays.duration_min_s) / 60)}<span>min</span></dd></div> : null}
            {todays.duration_min_s && todayKm && !cut ? <div><dt>Ritmo</dt><dd className="num">{mmss(todays.duration_min_s / todayKm)}–{mmss((todays.duration_max_s ?? todays.duration_min_s) / todayKm)}<span>al km</span></dd></div> : null}
            {simile ? <div><dt>L&apos;ultima simile</dt><dd className="num">{mmss(simile.time / (simile.dist / 1000))}<span>al km</span></dd><dd className="quando">{simile.hr ? `${int(simile.hr)} bpm, ` : ""}{day(simile.day, { weekday: "short", day: "numeric", month: "short" })}, {km1(simile.dist / 1000)} km</dd></div> : null}
          </dl>
          {cut && !chosen && todayKm ? (
            <form action={chooseKm} className="centro">
              <p className="poi prima">Con {km1(cut)} km la settimana chiude a {dec(weekDone + weekPlan - todayKm + cut, 1)}{avg4 && weekDone + weekPlan - todayKm + cut > avg4 * 1.3 + 0.05 ? ": ancora sopra la media, ma un lungo non si accorcia oltre un quarto." : "."}</p>
              <button className="bottone" name="km" value={cut}>Faccio {km1(cut)} km</button>
              <button className="secondo" name="km" value={todayKm}>Tengo i {km1(todayKm)}</button>
              <p className="fine">Altura annota la scelta. Su Runna e sull&apos;orologio restano {km1(todayKm)} km: a {km1(cut)} ti fermi tu.</p>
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
              <div><p style={{ fontWeight: 650 }}>{(a.name ?? "Corsa").replace(/(\d)km\b/g, "$1 km")}</p><p className="d">{doneToday.length > 1 ? `${dec(a.dist / 1000, 1)} km, ` : ""}{a.hr ? `${int(a.hr)} bpm medi` : "Battito non registrato"}{a.dist > 0 && a.time > 0 ? `, ${Math.floor(a.time / (a.dist / 1000) / 60)}:${String(Math.round(a.time / (a.dist / 1000)) % 60).padStart(2, "0")} al km` : ""}</p></div>
              <p className="v num">{hm(a.time)}</p>
            </Link>
          ))}
        </section>
      )}

      {body.checkinAvailable && (
        <form action={saveCheckin} className="senti">
          <p>E tu, come ti senti?</p>
          <div className="scala" role="group" aria-label="Come ti senti, da 1 a pezzi a 5 in forma">{[1, 2, 3, 4, 5].map((n) => <button key={n} name="feel" value={n} aria-pressed={feel === n} aria-label={`${n} su 5${n === 1 ? ", a pezzi" : n === 5 ? ", in forma" : ""}`} className="num">{n}</button>)}</div>
          <div className="scala-l"><span>a pezzi</span><span>in forma</span></div>
        </form>
      )}

      {g && (
        <section className="sez unita">
          <Link href="/v3/progressi" className="riga">
            <div style={{ minWidth: 0 }}><p className="t una">{g.name.replace(/ half marathon| mezza maratona/i, "")}</p><p className="d">{day(g.date, { weekday: "long", day: "numeric", month: "long" })}</p></div><p className="v num">{daysBetween(today, g.date)}<span className="u">giorni</span></p><Fr />
          </Link>
        </section>
      )}
      </div><div className="cb">
      <Polso today={today} week={{ done: weekDone, todo: weekPlan, avg4 }} runs={acts.filter((a) => RUN.includes(a.sport)).map((a) => ({ day: a.day, dist: a.dist }))} />
      {warn.length > 0 && (
        <section className="sez stretta">
          {warn.map((s) => (
            <div key={s.key} className="segnale"><div><p className="t">{s.label}</p><p className="d">{s.text.replace(/^./, (c) => c.toUpperCase())}</p></div>{s.value && <p className="v num">{s.value}</p>}</div>
          ))}
        </section>
      )}

      </div></div>
      <div className="coppia">
        <section className="campo chiara" aria-label="La settimana giorno per giorno">
          <h2>La settimana, giorno per giorno</h2>
          <Sette days={sette} today={today} />
          <ul className="leg"><li><i style={{ background: "var(--abete)" }} />corsa</li><li><i style={{ background: "var(--cielo)" }} />altre attività</li><li><i className="tratteggio" />in programma</li></ul>
        </section>
        <section className="polso" aria-label="Altre misure"><PolsoExtra today={today} race={raceTile} /></section>
      </div>
    </>
  );
}
