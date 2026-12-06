import Link from "next/link";
import { bodyData } from "@/lib/body-server";
import { forecast } from "@/lib/progress";
import { progressData } from "@/lib/progress-server";
import { day, dec, dur, int, paceS, todayLocal } from "@/lib/fmt";
import { V3Top } from "@/components/v3/Nav";
import { Cono } from "@/components/v3/Cono";

export const dynamic = "force-dynamic";
const Fr = () => <svg className="fr" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 4l5 5-5 5" /></svg>;
const r10 = (s: number) => Math.round(s / 10) * 10;
const corto = (n: string) => n.replace(/ half marathon| mezza maratona/i, "");

/** Progressi: quanto vali oggi sulla gara, come ci sei arrivato e cosa serve per l'obiettivo; sotto, le porte verso il resto. */
export default async function Progressi() {
  const today = todayLocal();
  const [p, body] = await Promise.all([progressData(today), bodyData(today)]), g = p.goal, fc = p.goalFc;
  const rhr = body.r.signals.find((x) => /battito/i.test(x.label)) ?? null;
  // storia della stima: a fine mese, con lo stesso metodo del numero di oggi; se non è mai cambiata non si disegna una linea piatta
  const ends: string[] = [];
  for (let i = 11; i >= 1; i--) { const d = new Date(today + "T12:00:00Z"); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - i + 1); d.setUTCDate(0); ends.push(d.toISOString().slice(0, 10)); }
  const hist = g ? ends.map((d) => { const f = forecast(p.list, g.distM, d); return f ? { d, v: Math.round(f.s) } : null; }).filter((x): x is { d: string; v: number } => x !== null) : [];
  const serie = fc && new Set([...hist.map((x) => x.v), Math.round(fc.s)]).size >= 2 ? hist : [];
  const dentro = fc && g?.target ? g.target >= fc.lo && g.target <= fc.hi : false;
  const headline = !g ? "Nessuna gara in programma." : fc ? `Oggi vali circa ${dur(r10(fc.s))}.` : "Manca un tempo di riferimento.";
  const why = !g ? "Le gare arrivano da Runna; puoi aggiungerne una negli obiettivi."
    : !fc ? "Serve una gara o un test recente per stimare il tempo."
    : !g.target ? `Mancano ${g.daysLeft} giorni.`
    : dentro ? `In linea con l'obiettivo di ${dur(g.target)}: la differenza di ${int(Math.abs(fc.gap))} secondi è dentro il margine della stima. Mancano ${g.daysLeft} giorni.`
    : fc.gap <= 0 ? `Sei sotto il tuo obiettivo di ${dur(g.target)} anche nel caso peggiore della stima. Mancano ${g.daysLeft} giorni.`
    : `Il tuo obiettivo, ${dur(g.target)}, è ancora fuori anche dal margine migliore della stima. Mancano ${g.daysLeft} giorni.`;
  const trend = p.trend === "su" ? "In miglioramento da quattro settimane" : p.trend === "giu" ? "In calo da quattro settimane" : p.trend === "stabile" ? "Stabile da quattro settimane" : "Metri per battito nelle corse all'aperto";

  return (
    <>
      <V3Top />
      <div className="pad">
        <p className="data">{g ? `${corto(g.name)}, ${day(g.date, { day: "numeric", month: "long" })}` : "Progressi"}</p>
        <h1>{headline}</h1>
        <p className="perche">{why}</p>
      </div>

      {g && fc && (
        <section className="campo">
          <h2>La stima, {serie.length ? `da ${day(serie[0].d, { month: "long" })} ` : "da oggi "}alla gara</h2>
          <Cono series={serie} today={today} race={g.date} now={fc.s} lo={fc.lo} hi={fc.hi} target={g.target} fromLabel={serie.length ? day(serie[0].d, { month: "long" }) : ""} raceLabel={day(g.date, { day: "numeric", month: "long" })} />
          <p className="nota">Il ventaglio è il margine della stima, non una previsione di miglioramento. Si basa su {fc.anchor.name ?? "l'ultimo tempo di riferimento"} di {fc.ageDays} giorni fa.</p>
        </section>
      )}

      {g && fc && g.target && fc.gap > 0 && p.test5k && (
        <section className="campo notte prova">
          <div><p className="e">{p.nextTest ? `Test il ${day(p.nextTest.date, { day: "numeric", month: "long" })}` : "Il test che lo dice"}</p><p className="t">5 km al massimo. Sotto questo tempo, {dur(g.target)} è alla portata</p><p className="e">{paceS(p.test5k / 5)} al km</p></div>
          <p className="v num">{dur(Math.round(p.test5k / 5) * 5)}</p>
        </section>
      )}

      <section className="sez">
        <h2>Approfondisci</h2>
        {g && <Link href="/gara" className="riga"><div><p className="t">La gara</p><p className="d">Ritmi e tempi sulle altre distanze</p></div><p className="v num">{g.daysLeft}<span className="u">giorni</span></p><Fr /></Link>}
        <Link href="/obiettivi" className="riga"><div><p className="t">Obiettivi</p><p className="d">Gare e test in calendario</p></div><span /><Fr /></Link>
        <Link href="/forma" className="riga"><div><p className="t">Forma</p><p className="d">{trend}</p></div>{p.trendPct !== null ? <p className="v num">{p.trendPct >= 0 ? "+" : "−"}{dec(Math.abs(p.trendPct), 1)}<span className="u">%</span></p> : <span />}<Fr /></Link>
        <Link href="/corpo" className="riga"><div><p className="t">Recupero</p><p className="d">Sonno, variabilità e battito a riposo</p></div>{rhr?.value ? <p className="v num">{rhr.value.replace(/\s*bpm.*$/, "")}<span className="u">bpm</span></p> : <span />}<Fr /></Link>
        <Link href="/salute" className="riga"><div><p className="t">Salute</p><p className="d">Peso, pressione e le misure di Apple Salute</p></div><span /><Fr /></Link>
        <Link href="/montagna" className="riga"><div><p className="t">Montagna</p><p className="d">Salite, dislivello e tempi previsti</p></div><span /><Fr /></Link>
        <Link href="/analisi" className="riga"><div><p className="t">Analisi</p><p className="d">Confronti tra periodi e contesti</p></div><span /><Fr /></Link>
      </section>
    </>
  );
}
