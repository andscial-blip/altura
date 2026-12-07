import Link from "next/link";
import { bodyData } from "@/lib/body-server";
import { forecast } from "@/lib/progress";
import { progressData } from "@/lib/progress-server";
import { day, dec, dur, int, paceS, todayLocal } from "@/lib/fmt";
import { addDays, daysBetween } from "@/lib/dates";
import { weekly } from "@/lib/queries";
import { Dato } from "@/components/v3/Dato";
import { V3Top } from "@/components/v3/Nav";
import { Cono } from "@/components/v3/Cono";

export const dynamic = "force-dynamic";
const Fr = () => <svg className="fr" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 4l5 5-5 5" /></svg>;
const r10 = (s: number) => Math.round(s / 10) * 10;
const km1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : dec(v, 1));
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
  const headline = !g ? "Nessuna gara in programma." : fc ? (fc.ageDays > 84 ? `A ${day(fc.anchor.day, { month: "long" })} valevi ${dur(r10(fc.s))}.` : `Oggi vali circa ${dur(r10(fc.s))}.`) : "Manca un tempo di riferimento.";
  const why = !g ? "Le gare arrivano da Runna; puoi aggiungerne una negli obiettivi."
    : !fc ? "Serve una gara o un test recente per stimare il tempo."
    : !g.target ? `Mancano ${g.daysLeft} giorni.`
    : dentro ? `Da allora non c'è un tempo più recente. `.repeat(fc.ageDays > 84 ? 1 : 0) + `In linea con l'obiettivo di ${dur(g.target)}: la differenza di ${int(Math.abs(r10(fc.s) - g.target))} secondi è dentro il margine della stima. Mancano ${g.daysLeft} giorni.`
    : fc.gap <= 0 ? `Sei sotto il tuo obiettivo di ${dur(g.target)} anche nel caso peggiore della stima. Mancano ${g.daysLeft} giorni.`
    : `Il tuo obiettivo, ${dur(g.target)}, è ancora fuori anche dal margine migliore della stima. Mancano ${g.daysLeft} giorni.`;
  const trend = !p.trend || !p.trendCtx || p.trendPct === null ? "Metri per battito, a parità di luogo"
    : `${p.trend === "su" ? "In crescita" : p.trend === "giu" ? "In calo" : "Stabile"} a parità di luogo: ${p.trendPct >= 0 ? "+" : "−"}${dec(Math.abs(p.trendPct), 1)}% da ${day(p.trendCtx.from + "-15", { month: "long" })}`;

  // dodici mesi in numeri e i migliori tempi
  const wk = await weekly(52);
  const mon0 = (() => { const d = new Date(today + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); })();
  const weeks = Array.from({ length: 26 }, (_, i) => addDays(mon0, -7 * (25 - i)));
  const kmW = weeks.map((d) => (wk.find((r) => r.week === d && r.fam === "corsa")?.dist_m ?? 0) / 1000);
  const tot = (f: (r: (typeof wk)[number]) => number, fam?: string) => wk.filter((r) => !fam || r.fam === fam).reduce((s, r) => s + f(r), 0);
  const yKm = tot((r) => r.dist_m, "corsa") / 1000, yN = tot((r) => r.n), yH = tot((r) => r.time_s) / 3600, yGain = tot((r) => r.gain_m);
  const best = (["5k", "10k", "hm"] as const).map((k) => ({ k, e: p.recAll[k] ?? null }));
  const BL: Record<string, string> = { "5k": "5 km", "10k": "10 km", hm: "Mezza" };

  return (
    <>
      <V3Top />
      <div className="pad">
        <p className="data">{g ? `${corto(g.name)}, ${day(g.date, { day: "numeric", month: "long" })}` : "Progressi"}</p>
        <h1>{headline}</h1>
        <p className="perche">{why}</p>
      </div>
      <div className="colonne"><div className="ca">

      {g && fc && (
        <section className="campo">
          <h2>La stima, {serie.length ? `da ${day(serie[0].d, { month: "long" })} ` : "da oggi "}alla gara</h2>
          <Cono series={serie} today={today} race={g.date} now={fc.s} lo={fc.lo} hi={fc.hi} target={g.target} fromLabel={serie.length ? day(serie[0].d, { month: "long" }) : ""} raceLabel={day(g.date, { day: "numeric", month: "long" })} />
          <p className="nota">La fascia è il margine della stima, non una previsione di miglioramento{g.target ? `; la linea a puntini è l'obiettivo, ${dur(g.target)}` : ""}. Si basa su {fc.anchor.name ?? "l'ultimo tempo di riferimento"} di {fc.ageDays} giorni fa{fc.ageDays > 84 ? ": è vecchio, una gara o un test recente restringono il margine" : ""}.</p>
        </section>
      )}

      {g && fc && g.target && fc.gap > 0 && p.test5k && (
        <section className="campo notte prova">
          <div><p className="e">{p.nextTest ? `Test il ${day(p.nextTest.date, { day: "numeric", month: "long" })}` : "Il test che lo dice"}</p><p className="t">5 km al massimo. Sotto questo tempo, {dur(g.target)} è alla portata</p><p className="e">{paceS(p.test5k / 5)} al km</p></div>
          <p className="v num">{dur(Math.round(p.test5k / 5) * 5)}</p>
        </section>
      )}

      <section className="polso anno" aria-label="Gli ultimi dodici mesi">
        <div className="dati">
          <Dato label="Chilometri di corsa" value={int(yKm)} unit="km" note="ultimi dodici mesi" />
          <Dato label="Uscite" value={int(yN)} note="ultimi dodici mesi, tutti gli sport" />
          <Dato label="Ore in movimento" value={int(yH)} unit="h" note="ultimi dodici mesi" />
          <Dato href="/montagna" label="Dislivello" value={int(yGain)} unit="m" note="ultimi dodici mesi" />
        </div>
      </section>
      </div><div className="cb">
      <section className="polso" aria-label="I tuoi numeri">
        <div className="dati tre">
          {best.map(({ k, e }) => <Dato key={k} href={e?.id ? `/attivita/${e.id}` : "/gara"} label={BL[k]} value={e ? dur(e.s) : "–"} note={e ? `record, ${day(e.day, { day: "numeric", month: "short", year: "2-digit" })}` : "nessun tempo"} />)}
        </div>
        <div className="dati">
          <Dato href="/allenamento" label="Corsa, ultime 26 settimane" value={km1(kmW[25])} unit="km" values={kmW} bars larga note="questa settimana" />
        </div>
      </section>
      <section className="sez">
        <h2>Approfondisci</h2>
        <div className="tessere">
          {g && <Link href="/gara" className="tessera"><p className="t">La gara</p><p className="v num">{g.daysLeft}<span className="u">giorni</span></p><p className="d">Ritmi e altre distanze</p></Link>}
          <Link href="/forma" className="tessera"><p className="t">Forma</p><p className="v num">{p.trendPct !== null ? <>{p.trendPct >= 0 ? "+" : "−"}{dec(Math.abs(p.trendPct), 1)}<span className="u">%</span></> : "–"}</p><p className="d">{p.trend === "su" ? "In crescita" : p.trend === "giu" ? "In calo" : p.trend === "stabile" ? "Stabile" : "Metri per battito"}, a parità di luogo</p></Link>
          <Link href="/corpo" className="tessera"><p className="t">Recupero</p><p className="v num">{rhr?.value ? <>{rhr.value.replace(/\s*bpm.*$/, "")}<span className="u">bpm</span></> : "–"}</p><p className="d">Battito a riposo, sonno, variabilità</p></Link>
          <Link href="/obiettivi" className="tessera"><p className="t">Obiettivi</p><p className="v num">{p.nextTest ? <>{daysBetween(today, p.nextTest.date)}<span className="u">giorni</span></> : "–"}</p><p className="d">{p.nextTest ? "Al prossimo test" : "Gare e test in calendario"}</p></Link>
        </div>
        <Link href="/montagna" className="riga"><div><p className="t">Montagna</p><p className="d">Salite, dislivello e tempi previsti</p></div><span /><Fr /></Link>
        <Link href="/analisi" className="riga"><div><p className="t">Analisi</p><p className="d">Confronti tra periodi e contesti</p></div><span /><Fr /></Link>
      </section>
      </div></div>
    </>
  );
}
