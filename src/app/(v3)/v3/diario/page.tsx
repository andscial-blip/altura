import Link from "next/link";
import { activities, checkins, dailyMulti, periodActs, planned, syncHealth } from "@/lib/queries";
import { syncAlerts } from "@/lib/sync-health";
import { validDaily } from "@/lib/stats";
import { addDays, daysBetween, monday } from "@/lib/dates";
import { day as fday, dec, hm, int, sportLabel, todayLocal } from "@/lib/fmt";
import { CONTEXT_LABEL, type Context } from "@/lib/readiness";
import { RUN, weekState } from "@/lib/week";
import { V3Top } from "@/components/v3/Nav";
import { AutoSave } from "@/components/AutoSave";
import { saveCheckin, saveNote } from "../../../(app)/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Diario · Altura" };
const METRICS = ["resting_hr", "hrv_night", "hrv_baseline_low", "sleep_s", "stress_avg", "steps"];
const FEEL = ["", "a pezzi", "stanco", "normale", "bene", "in forma"];
const sp1 = (s: string) => s.replace(/(\d)km\b/g, "$1 km");
const km1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : dec(v, 1));
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const Fr = () => <svg className="fr" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 4l5 5-5 5" /></svg>;
const Ar = ({ back }: { back?: boolean }) => <svg className="v3-i" viewBox="0 0 24 24" aria-hidden="true"><path d={back ? "M14.5 6l-6 6 6 6" : "M9.500 6l6 6-6 6"} /></svg>;

/** Diario: un giorno per volta. La frase dice cosa è successo, la nota è la protagonista, sotto le uscite e come stavi. */
export default async function Diario({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const today = todayLocal(), sp = await searchParams;
  const d = sp.g && /^\d{4}-\d{2}-\d{2}$/.test(sp.g) && sp.g <= today ? sp.g : today;
  const mon = monday(d), days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const [acts, plan, dm, cks, weekActs] = await Promise.all([
    activities({ from: d, to: d, limit: 20, sort: "vecchie" }), planned(d, d), dailyMulti(METRICS, daysBetween(mon, today) + 40), checkins(addDays(mon, -1)), periodActs(mon),
  ]);
  const m = (k: string) => { const p = (dm[k] ?? []).find((x) => x.day === d); return p ? validDaily(k, p.value) : null; };
  const ck = cks.find((c) => c.day === d) ?? null;
  const sleep = m("sleep_s"), hrv = m("hrv_night"), lo = m("hrv_baseline_low"), rhr = m("resting_hr"), stress = m("stress_avg"), steps = m("steps");
  const rhrPrev = (dm.resting_hr ?? []).filter((x) => x.day < d && x.day >= addDays(d, -30)).map((x) => x.value);
  const rhrAvg = rhrPrev.length >= 7 ? rhrPrev.reduce((a, b) => a + b, 0) / rhrPrev.length : null;

  const A = acts.map((a) => ({ id: a.id, sport: a.sport, name: a.name, km: Number(a.distance_m ?? 0) / 1000, s: Number(a.moving_s ?? a.elapsed_s ?? 0), hr: a.avg_hr === null ? null : Number(a.avg_hr) }));
  const runKm = A.filter((a) => RUN.includes(a.sport)).reduce((s, a) => s + a.km, 0), totS = A.reduce((s, a) => s + a.s, 0);
  const maxKm = Math.max(1, ...days.map((x) => weekActs.filter((a) => a.day === x).reduce((t, a) => t + a.dist, 0) / 1000));
  const pl = plan.find((p) => p.state !== "rimosso" && (p.km || p.type !== "forza")) ?? null;
  const headline = runKm >= 0.5 ? `${km1(runKm)} km di corsa.`
    : A.length ? `${cap(sportLabel(A[0].sport))}, ${hm(totS)}.`
    : d === today ? (pl && pl.state === "programmato" ? "Oggi si corre ancora." : "Oggi nessuna uscita.")
    : pl && pl.state === "programmato" ? "Seduta non fatta." : "Giorno di riposo.";
  // oggi vale lo stesso consiglio della schermata Oggi: se il carico chiede di accorciare, lo dice anche qui
  const wk = d === today ? weekState(today, await periodActs(addDays(today, -35)), await planned(today, addDays(today, 7))) : null;
  const cutKm = wk && wk.todays ? wk.la.cutTo : null;
  const staleG = d === today ? syncAlerts(await syncHealth()).find((x) => x.source === "garmin") ?? null : null;
  const why = [
    A.length ? `${hm(totS)} in ${A.length === 1 ? "un'uscita" : `${A.length} uscite`}${pl ? `, in programma: ${sp1(pl.title).replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase())}` : ""}.` : pl ? `In programma: ${sp1(pl.title).replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase())}${cutKm ? `; per il carico della settimana Altura ne consiglia ${km1(cutKm)}` : ""}.` : null,
    ck?.feel ? `Ti sentivi ${FEEL[ck.feel]}.`.replace("Ti sentivi", d === today ? "Ti senti" : "Ti sentivi") : null,
  ].filter(Boolean).join(" ");

  const corpo = [
    sleep !== null && { t: "Sonno", d: sleep < 6 * 3600 ? "Meno di 6 ore" : "Notte regolare", v: hm(sleep), u: "" },
    hrv !== null && { t: "Variabilità notturna", d: lo !== null ? (hrv < lo ? "Ultima notte, sotto la tua fascia" : "Ultima notte, nella tua fascia") : "Media della notte", v: int(hrv), u: "ms" },
    rhr !== null && { t: "Battito a riposo", d: rhrAvg ? `Media di 30 giorni ${int(rhrAvg)}` : "Al risveglio", v: int(rhr), u: "bpm" },
    stress !== null && { t: "Stress medio", d: "Scala Garmin da 0 a 100", v: int(stress), u: "" },
    steps !== null && { t: "Passi", d: "Nella giornata", v: int(steps), u: "" },
  ].filter(Boolean) as { t: string; d: string; v: string; u: string }[];

  return (
    <>
      <V3Top />
      <div className="colonne"><div className="ca">
      <div className="pad">
        <p className="data">{cap(fday(d, { weekday: "long", day: "numeric", month: "long" }))}{d === today ? ", oggi" : d === addDays(today, -1) ? ", ieri" : ""}</p>
        <h1>{headline}</h1>
        {why && <p className="perche">{why}</p>}
      </div>

      <nav className="giorni" aria-label="Giorni della settimana">
        <Link href={`/v3/diario?g=${addDays(mon, -1)}`} className="fz" aria-label="Settimana precedente"><Ar back /></Link>
        {days.map((x) => {
          const kmDay = weekActs.filter((a) => a.day === x).reduce((t, a) => t + a.dist, 0) / 1000, has = weekActs.some((a) => a.day === x);
          const label = `${fday(x, { weekday: "long", day: "numeric", month: "long" })}${has ? `, ${kmDay >= 0.5 ? `${dec(kmDay, 1)} km` : "con attività"}` : ""}`;
          const inner = <><small aria-hidden="true">{fday(x, { weekday: "narrow" })}</small><b className="num" aria-hidden="true">{Number(x.slice(8))}</b><i className={has ? "on" : undefined} style={has ? { height: `${Math.round(4 + 10 * Math.min(1, kmDay / maxKm))}px` } : undefined} aria-hidden="true" /></>;
          return x > today ? <span key={x} className="g fut" aria-label={label}>{inner}</span>
            : <Link key={x} href={`/v3/diario?g=${x}`} className="g" aria-current={x === d ? "date" : undefined} aria-label={label} scroll={false}>{inner}</Link>;
        })}
        {addDays(mon, 7) <= today ? <Link href={`/v3/diario?g=${addDays(mon, 7)}`} className="fz" aria-label="Settimana successiva"><Ar /></Link> : <span className="fz off" aria-hidden="true"><Ar /></span>}
      </nav>
      <p className="leg-g"><i aria-hidden="true" />la barra è alta quanto i chilometri del giorno</p>

      <section className="campo nuda" aria-label="La tua nota">
        <form action={saveNote} className="nota-f" autoComplete="off">
          <input type="hidden" name="day" value={d} />
          <div className="testa"><h2><label htmlFor="note">La tua nota</label></h2><AutoSave /></div>
          <textarea id="note" name="note" rows={3} aria-describedby="nota-stato" maxLength={1000} defaultValue={ck?.note ?? ""} placeholder="Sensazioni, dolori, meteo, cosa ha funzionato" />
          <button type="submit" className="testuale salva">Salva la nota</button>
        </form>
      </section>

      {A.length > 0 && (
        <section className="sez">
          <h2>{A.length === 1 ? "L'uscita" : "Le uscite"}</h2>
          {A.map((a) => (
            <Link key={a.id} href={`/attivita/${a.id}`} className="riga">
              <div><p className="t">{a.name ? sp1(a.name) : cap(sportLabel(a.sport))}</p><p className="d">{hm(a.s)}{a.hr ? `, ${int(a.hr)} bpm medi` : ""}</p></div>
              {a.km >= 0.05 ? <p className="v num">{dec(a.km, 1)}<span className="u">km</span></p> : <span />}<Fr />
            </Link>
          ))}
        </section>
      )}

      </div><div className="cb">
      <section className="sez">
        <h2>{d === today && !staleG ? "Come stai" : "Come stavi"}</h2>
        {staleG && <p className="d">Garmin è fermo{staleG.since ? ` dal ${staleG.since}` : ""}: i valori qui sotto sono gli ultimi arrivati.</p>}
        {d === today ? (
          <form action={saveCheckin} className="senti dentro">
            <div className="scala" role="group" aria-label="Come ti senti, da 1 a pezzi a 5 in forma">{[1, 2, 3, 4, 5].map((n) => <button key={n} name="feel" value={n} aria-pressed={ck?.feel === n} aria-label={`${n} su 5${n === 1 ? ", a pezzi" : n === 5 ? ", in forma" : ""}`} className="num">{n}</button>)}</div>
            <div className="scala-l"><span>a pezzi</span><span>in forma</span></div>
            <p className="d">{ck?.feel ? `Hai risposto ${ck.feel} su 5. Scegli un altro numero per cambiare.` : "Scegli un numero per rispondere."}</p>
          </form>
        ) : ck?.feel ? <p className="norma">Alla domanda del mattino hai risposto <b>{ck.feel} su 5</b>, {FEEL[ck.feel]}{ck.context.length ? `. Contesto: ${ck.context.map((c) => CONTEXT_LABEL[c as Context]?.toLowerCase() ?? c).join(", ")}` : ""}.</p> : null}
        {corpo.map((b) => (
          <div key={b.t} className="riga piana"><div><p className="t">{b.t}</p><p className="d">{b.d}</p></div><p className={`v num${b.t === "Sonno" && sleep !== null && sleep < 6 * 3600 ? " att" : ""}`}>{b.v}{b.u && <span className="u">{b.u}</span>}</p></div>
        ))}
        {corpo.length === 0 && <p className="norma">Nessun dato del corpo per questo giorno: arrivano da Garmin alla prossima sincronizzazione.</p>}
      </section>

      <section className="sez unita">
        <Link href={`/diario?g=${d}`} className="riga"><div><p className="t">Peso, energia, dolori, alimentazione</p><p className="d">La scheda completa del giorno</p></div><span /><Fr /></Link>
      </section>
      </div></div>
    </>
  );
}
