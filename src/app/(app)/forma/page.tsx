import { checkins, dailyMulti, runsCtx } from "@/lib/queries";
import { context, ctxChange, CTX_COLOR, CTX_LABEL, hrAtPace, influences, monthlyEfficiency, period, weeklyLoad, type Ctx } from "@/lib/analysis";
import { validDaily } from "@/lib/stats";
import { addDays, monday } from "@/lib/dates";
import { day as fday, dec, int, todayLocal } from "@/lib/fmt";
import { StackBars, TimeChart } from "@/components/charts";
import { Card, Empty, Head, Info, Legend, Verdict } from "@/components/Head";
import { CONTEXT_LABEL, type Context } from "@/lib/readiness";

export const dynamic = "force-dynamic";
export const metadata = { title: "Forma · Altura" };

const FLAG_LABEL: Record<string, string> = { ...Object.fromEntries(Object.entries(CONTEXT_LABEL).map(([k, v]) => [k, v])), pocoSonno: "Notte sotto le 6 ore", mangiatoMale: "Mangiato poco o male", pocaAcqua: "Meno di 1,5 litri d'acqua", seduta: "Giorno con seduta di corsa" };

/** Forma: sto migliorando davvero? Confronti solo a parità di contesto (luogo, tapis roulant) e contro la propria storia. */
export default async function Page() {
  const today = todayLocal();
  const mon = monday(today);
  const [rows, dm, cks] = await Promise.all([runsCtx(addDays(today, -400)), dailyMulti(["resting_hr", "hrv_night", "sleep_s"], 400), checkins(addDays(today, -200))]);
  const ser = (m: string) => (dm[m] ?? []).map((p) => ({ day: p.day, value: validDaily(m, p.value) })).filter((p): p is { day: string; value: number } => p.value !== null);
  const d = { rhr: ser("resting_hr"), hrv: ser("hrv_night"), sleep: ser("sleep_s") };

  const months: string[] = [];
  for (let i = 11; i >= 0; i--) { const x = new Date(today.slice(0, 7) + "-15T12:00:00Z"); x.setUTCMonth(x.getUTCMonth() - i); months.push(x.toISOString().slice(0, 7)); }
  const effS = monthlyEfficiency(rows, months).filter((s) => s.pts.some((p) => p.v !== null));
  const changes = ctxChange(effS);
  const paceS = hrAtPace(rows, months, 290, 330).filter((s) => s.pts.some((p) => p.v !== null));            // 4:50–5:30 al km
  const mLabel = (m: string) => fday(m + "-15", { month: "short" });
  const toSeries = (s: { ctx: Ctx; pts: { m: string; v: number | null }[] }[]) => s.map((x) => ({ name: CTX_LABEL[x.ctx], color: CTX_COLOR[x.ctx], kind: "line" as const, gapDays: 70, pts: x.pts.map((p) => ({ d: p.m + "-15", v: p.v })) }));
  const best = [...changes].sort((a, b) => b.pct - a.pct)[0] ?? null;
  const worse = changes.filter((c) => c.pct < -2);

  // confronto tra periodi: ultimi 30 giorni, i 30 prima, gli stessi 30 di un anno fa
  const P = [
    { k: "Ultimi 30 giorni", p: period(rows, d, addDays(today, -29), today) },
    { k: "30 giorni prima", p: period(rows, d, addDays(today, -59), addDays(today, -30)) },
    { k: "Un anno fa", p: period(rows, d, addDays(today, -394), addDays(today, -365)) },
  ];
  const yearAgoEmpty = P[2].p.runs === 0 && P[2].p.rhr === null;
  const cmpRows: { l: string; f: (p: (typeof P)[number]["p"]) => string }[] = [
    { l: "Corse", f: (p) => int(p.runs) }, { l: "Chilometri", f: (p) => dec(p.km, 0) }, { l: "Ore", f: (p) => dec(p.hours, 1) }, { l: "Corsa più lunga", f: (p) => (p.longest ? `${dec(p.longest, 1)} km` : "–") },
    { l: "Battito a riposo", f: (p) => (p.rhr ? int(p.rhr) : "–") }, { l: "Variabilità notturna", f: (p) => (p.hrv ? `${int(p.hrv)} ms` : "–") }, { l: "Sonno medio", f: (p) => (p.sleepH ? `${dec(p.sleepH, 1)} h` : "–") },
  ];

  // carico: 16 settimane
  const weeks = Array.from({ length: 16 }, (_, i) => addDays(mon, 7 * (i - 15)));
  const wl = weeklyLoad(rows, weeks, addDays);
  const last = wl[wl.length - 2], cur = wl[wl.length - 1];

  // cosa influenza il recupero: fattori del diario e del giorno, notte seguente
  const runDays = new Set(rows.map((r) => r.day));
  const days = cks.filter((c) => c.day < today).map((c) => {
    const flags = [...c.context];
    const sl = d.sleep.find((x) => x.day === c.day)?.value;
    if (sl !== undefined && sl < 6 * 3600) flags.push("pocoSonno");
    if (c.extra?.food === 1) flags.push("mangiatoMale");
    if (typeof c.extra?.water === "number" && c.extra.water < 1.5) flags.push("pocaAcqua");
    if (runDays.has(c.day)) flags.push("seduta");
    return { day: c.day, flags };
  });
  const inf = influences(days, d.hrv, d.rhr, addDays, 5);
  const ready = inf.filter((x) => x.ready);

  return (
    <div className="stack-l">
      <Head icon="trend" title="Forma" back={{ href: "/gara", label: "Progressi" }} sub="Sto migliorando davvero? Confronti solo a parità di luogo e contro la tua storia." />

      <div className="card">
        <Verdict level={best ? (best.pct > 2 ? "verde" : worse.length === changes.length ? "giallo" : "verde") : "na"}
          sub={changes.length ? changes.map((c) => `${CTX_LABEL[c.ctx]}: ${c.pct >= 0 ? "+" : "−"}${dec(Math.abs(c.pct), 1)}% da ${mLabel(c.from)} a ${mLabel(c.to)}`).join(" · ") : "Servono almeno due mesi con due corse nello stesso luogo."}>
          {best ? (best.pct > 2 ? `A parità di luogo stai migliorando: ${CTX_LABEL[best.ctx]} +${dec(best.pct, 1)}%.` : best.pct < -2 ? "A parità di luogo l'efficienza è in calo." : "A parità di luogo l'efficienza è stabile.") : "Ancora pochi dati per un confronto a parità di luogo."}
        </Verdict>
      </div>

      <div className="grid g2">
        <Card title="Efficienza per luogo" icon="trend" aside={<Info title="Efficienza per luogo"><p>Metri percorsi per ogni battito del cuore, nelle corse da 4 km in su: più è alto, meno ti costa lo stesso passo. Un punto per mese, solo con almeno 2 corse in quel luogo.</p><p>Le linee non vanno confrontate tra loro: caldo umido, quota e tapis roulant spostano il valore del 10–20% a parità di forma. Conta l&apos;andamento di ciascuna.</p><p>Sul tapis roulant la distanza è stimata dall&apos;orologio: valori indicativi.</p></Info>}>
          {effS.length ? (<>
            <TimeChart label="Metri per battito, per mese e per luogo" from={months[0] + "-01"} to={today} today={false} fmt={(v) => dec(v, 2)} unit="m" height={170} maxGapDays={70} series={toSeries(effS)} />
            <Legend items={effS.map((s) => ({ label: CTX_LABEL[s.ctx], color: CTX_COLOR[s.ctx], line: true }))} />
          </>) : <Empty inline icon="trend" title="Nessuna corsa con il battito negli ultimi 12 mesi" />}
        </Card>

        <Card title="Battito a parità di passo" icon="heart" aside={<Info title="Battito a parità di passo"><p>Battito medio delle corse fatte tra 4:50 e 5:30 al km, per mese e per luogo. Se scende a parità di luogo, lo stesso passo ti costa meno.</p><p>Una corsa con ripetute dentro questa fascia alza la media: è un indicatore di tendenza.</p></Info>}>
          {paceS.length ? (<>
            <TimeChart label="Battito medio tra 4:50 e 5:30 al km" from={months[0] + "-01"} to={today} today={false} fmt={(v) => int(v)} unit="bpm" height={170} maxGapDays={70} series={toSeries(paceS)} />
            <Legend items={paceS.map((s) => ({ label: CTX_LABEL[s.ctx], color: CTX_COLOR[s.ctx], line: true }))} />
          </>) : <Empty inline icon="heart" title="Nessuna corsa in questa fascia di passo" />}
        </Card>

        <Card title="Carico settimanale" icon="load" aside={<Info title="Carico settimanale"><p>Chilometri di corsa per settimana e media delle 4 settimane precedenti (la linea). Restare entro il +30% sulla media riduce il rischio di sovraccarico.</p><p>Il carico di Garmin non è mostrato quando mancano attività sincronizzate da Garmin.</p></Info>}>
          <p style={{ fontWeight: 600 }}>{last?.avg4 ? `Settimana scorsa ${dec(last.km, 0)} km, ${last.km >= last.avg4 ? "+" : "−"}${int(Math.abs((last.km / last.avg4 - 1) * 100))}% sulla media delle 4 prima. Questa: ${dec(cur.km, 0)} km finora.` : `Questa settimana ${dec(cur.km, 0)} km finora.`}</p>
          <div style={{ marginTop: 10 }}>
            <StackBars cats={weeks} stacks={[{ name: "Corsa", color: "var(--run)", values: wl.map((w) => w.km) }]} line={{ name: "Media 4 settimane prima", values: wl.map((w) => w.avg4) }} fmt={(v) => dec(v, 0)} unit="km" height={150} label="Chilometri di corsa per settimana, ultime 16 settimane" catLabel={(w) => fday(w, { day: "numeric", month: "short" })} highlight={15} />
          </div>
          <Legend items={[{ label: "Chilometri", color: "var(--run)" }, { label: "Media 4 settimane prima", color: "var(--ink)", line: true }]} />
        </Card>

        <Card title="Periodi a confronto" icon="calendar">
          <div className="cmp" role="table" aria-label="Confronto tra periodi">
            <div role="row" className="cmp-h"><span role="columnheader" /><span role="columnheader">{P[0].k}</span><span role="columnheader">{P[1].k}</span><span role="columnheader">{P[2].k}</span></div>
            {cmpRows.map((r) => (
              <div role="row" key={r.l}><span role="rowheader">{r.l}</span><b role="cell">{r.f(P[0].p)}</b><span role="cell">{r.f(P[1].p)}</span><span role="cell">{yearAgoEmpty ? "–" : r.f(P[2].p)}</span></div>
            ))}
          </div>
          {yearAgoEmpty && <p className="note" style={{ marginTop: 8 }}>Un anno fa non ci sono dati registrati in Altura.</p>}
        </Card>
      </div>

      <Card title="Cosa influenza il tuo recupero" icon="hrv" aside={<Info title="Cosa influenza il recupero"><p>Per ogni fattore del diario (contesto del mattino, sonno corto, alimentazione, acqua, giorno con corsa) si confronta la notte seguente: variabilità e battito a riposo dei giorni con quel fattore contro i giorni senza.</p><p>Servono almeno 5 giorni con e 5 senza. È un&apos;associazione, non una prova di causa: più giorni compili, più è affidabile.</p></Info>}>
        {ready.length ? (
          <ul className="infl">
            {ready.map((x) => (
              <li key={x.flag}>
                <span className="f">{FLAG_LABEL[x.flag] ?? x.flag}<small>{x.n} giorni</small></span>
                <span className={`v ${x.dHrv! <= -2 ? "dn" : x.dHrv! >= 2 ? "up" : ""}`}>{x.dHrv! >= 0 ? "+" : "−"}{dec(Math.abs(x.dHrv!), 1)} ms<small>variabilità la notte dopo</small></span>
                <span className="v">{x.dRhr === null ? "–" : `${x.dRhr >= 0 ? "+" : "−"}${dec(Math.abs(x.dRhr), 1)} bpm`}<small>battito a riposo</small></span>
              </li>
            ))}
          </ul>
        ) : <Empty inline icon="hrv" title="Servono più giorni di diario" text={inf.length ? `Finora: ${inf.slice(0, 4).map((x) => `${(FLAG_LABEL[x.flag] ?? x.flag).toLowerCase()} ${x.n} ${x.n === 1 ? "giorno" : "giorni"}`).join(", ")}. Ne servono almeno 5 per fattore.` : "Rispondi alla domanda del mattino e compila il diario: dopo qualche settimana qui vedrai cosa pesa di più sulle tue notti."} action={{ href: "/diario", label: "Apri il diario" }} />}
      </Card>
    </div>
  );
}
