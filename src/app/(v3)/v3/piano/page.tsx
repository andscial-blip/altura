import Link from "next/link";
import { periodActs, planned, weekly, zoneRows } from "@/lib/queries";
import { getSetting } from "@/lib/db";
import { bodyData } from "@/lib/body-server";
import { intensity } from "@/lib/training";
import { RUN, weekState } from "@/lib/week";
import { addDays } from "@/lib/dates";
import { day, dec, hm, int, sportLabel, todayLocal } from "@/lib/fmt";
import { Anello } from "@/components/v3/Anello";
import { Dato } from "@/components/v3/Dato";
import { V3Top } from "@/components/v3/Nav";

export const dynamic = "force-dynamic";
const km1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : dec(v, 1));
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const nome = (type: string, title: string) => (type === "lungo" ? "Lungo" : type === "facile" ? "Corsa facile" : title.replace(/\.$/, "").replace(/(\d)km\b/g, "$1 km"));
const OGGI: Record<string, string> = { lungo: "Oggi il lungo.", facile: "Oggi corsa facile.", gara: "Oggi la gara.", test: "Oggi il test." };
const Fr = () => <svg className="fr" viewBox="0 0 18 18" aria-hidden="true"><path d="M7 4l5 5-5 5" /></svg>;

/** Piano: la settimana come linea di marcia, un giorno per riga; poi quanto corri facile e cosa arriva la settimana prossima. */
export default async function Piano() {
  const today = todayLocal();
  const [acts, plan, body, choice] = await Promise.all([periodActs(addDays(today, -35)), planned(addDays(today, -7), addDays(today, 14)), bodyData(today), getSetting<{ day: string; km: number | null }>("today_choice")]);
  const w = weekState(today, acts, plan), mon = w.mon, sun = addDays(mon, 6);
  const zones = await zoneRows(addDays(mon, -21));
  const z = intensity(zones);
  const cut = body.r.level === "rosso" ? null : w.la.cutTo;
  const chosen = choice && choice.day === today && choice.km ? choice.km : null;
  const doKm = chosen ?? cut ?? w.todayKm;

  const week = plan.filter((p) => p.day >= mon && p.day <= sun && p.state !== "rimosso");
  const sessions = week.filter((p) => p.km || p.type !== "forza");
  const fatte = sessions.filter((p) => p.state === "completato" || acts.some((a) => a.day === p.day && RUN.includes(a.sport))).length;
  const saltate = sessions.filter((p) => p.state === "programmato" && p.day < today).length;
  const curWeek = week.find((p) => p.week)?.week ?? null;

  const headline = w.todays ? `${w.done > 0 ? `${dec(w.done, 1)} km fatti. ` : ""}${OGGI[w.todays.type] ?? "Oggi qualità."}`
    : w.todo > 0 ? `${dec(w.done, 1)} km fatti, ne restano ${km1(w.todo)}.`
    : w.done > 0 ? `Settimana chiusa a ${dec(w.done, 1)} km.` : "Settimana di riposo.";
  const why: string[] = [];
  if (sessions.length) why.push(`${cap(conta(fatte))} ${fatte === 1 ? "seduta" : "sedute"} su ${conta(sessions.length)}${saltate ? `, ${conta(saltate)} non ${saltate === 1 ? "fatta" : "fatte"}` : ""}.`);
  if (w.todays && w.todayKm && doKm && doKm < w.todayKm) why.push(`${chosen ? "Oggi hai scelto" : "Altura consiglia"} ${km1(doKm)} km invece di ${km1(w.todayKm)}, per chiudere a ${dec(w.done + w.todo - w.todayKm + doKm, 1)} invece di ${dec(w.done + w.todo, 1)}.`);
  else if (w.avg4 && w.la.pct !== null && w.todo > 0) why.push(`A fine settimana ${dec(w.done + w.todo, 1)} km, il ${int(Math.abs(w.la.pct))}% ${w.la.pct >= 0 ? "sopra" : "sotto"} la tua media di ${int(w.avg4)}.`);

  const giorni = Array.from({ length: 7 }, (_, i) => addDays(mon, i)).map((d) => {
    const p = week.filter((x) => x.day === d), a = acts.filter((x) => x.day === d);
    return { d, p, a };
  });

  const next = plan.filter((p) => p.day > sun && p.day <= addDays(sun, 7) && p.state === "programmato");
  const nextKm = next.reduce((s, p) => s + Number(p.km ?? 0), 0);
  const nextLong = next.filter((p) => p.type === "lungo" && p.km).sort((a, b) => Number(b.km) - Number(a.km))[0];

  // i numeri della settimana e le dodici settimane di corsa
  const wk = await weekly(12);
  const weeks12 = Array.from({ length: 12 }, (_, i) => addDays(mon, -7 * (11 - i))).map((d) => (wk.find((r) => r.week === d && r.fam === "corsa")?.dist_m ?? 0) / 1000);
  const wActs = acts.filter((a) => a.day >= mon && a.day <= sun), wRuns = wActs.filter((a) => RUN.includes(a.sport));
  const wTime = wActs.reduce((s, a) => s + a.time, 0), wGain = wActs.reduce((s, a) => s + a.gain, 0);
  const wLong = wRuns.reduce((m, a) => Math.max(m, a.dist), 0) / 1000;
  const prev4 = weeks12.slice(7, 11), avg12 = prev4.some((v) => v > 0) ? prev4.reduce((a, v) => a + v, 0) / 4 : null;

  return (
    <>
      <V3Top />
      <div className="pad">
        <p className="data">{curWeek ? `Settimana ${curWeek}, ` : ""}{curWeek ? "dal" : "Dal"} {day(mon, { day: "numeric", month: mon.slice(5, 7) === sun.slice(5, 7) ? undefined : "long" })} al {day(sun, { day: "numeric", month: "long" })}</p>
        <h1>{headline}</h1>
        {why.length > 0 && <p className="perche">{why.join(" ")}</p>}
      </div>
      <div className="colonne"><div className="ca">

      <ol className="marcia">
        {giorni.map(({ d, p, a }) => {
          const oggi = d === today, lab = oggi ? `Oggi, ${day(d, { weekday: "long", day: "numeric" })}` : cap(day(d, { weekday: "long", day: "numeric" }));
          if (a.length) {
            const tot = a.reduce((s, x) => s + x.dist, 0) / 1000, run = a.find((x) => RUN.includes(x.sport)) ?? a[0];
            const pl = p.find((x) => x.km || x.type !== "forza");
            const t = pl && RUN.includes(run.sport) ? nome(pl.type, pl.title) : sportLabel(run.sport);
            return (
              <li key={d} className={`f${oggi ? " o" : ""}`}><span className="p" />
                <Link href={`/attivita/${run.id}`}><p className="g">{lab}</p><p className="t">{t}</p><p className="n">{hm(a.reduce((s, x) => s + x.time, 0))}{run.sport === "treadmill" ? " sul tapis roulant" : ""}{a.length > 1 ? `, ${conta(a.length)} uscite` : ""}</p></Link>
                {tot > 0.05 ? <p className="k num">{dec(tot, 1)}<span className="u">km</span></p> : <span />}
              </li>
            );
          }
          const pl = p.find((x) => x.state === "programmato" || x.state === "completato");
          if (!pl) return <li key={d} className={`r${oggi ? " o" : ""}`}><span className="p" /><div><p className="g">{lab}</p><p className="t">Riposo</p></div><span /></li>;
          const persa = d < today && pl.state === "programmato", k = pl.km ? Number(pl.km) : null;
          return (
            <li key={d} className={oggi ? "o" : persa ? "x" : ""}><span className="p" />
              <Wrap oggi={oggi}><p className="g">{lab}</p><p className="t">{nome(pl.type, pl.title)}</p>
                <p className="n">{persa ? "Non fatta" : pl.duration_min_s ? (pl.duration_max_s && pl.duration_max_s !== pl.duration_min_s ? `Tra ${hm(pl.duration_min_s)} e ${hm(pl.duration_max_s)}` : hm(pl.duration_min_s)) : "In programma"}</p></Wrap>
              {k ? <p className="k num">{km1(k)}<span className="u">km</span>{oggi && doKm && doKm < k ? <span className="di">{chosen ? "ne fai" : "consigliati"} {km1(doKm)}</span> : null}</p> : <span />}
            </li>
          );
        })}
      </ol>

      {z && (
        <section className="sez">
          <h2>{z.easy >= 0.8 ? "I facili li corri facili" : z.ok ? "I facili sono un po' veloci" : "Troppo tempo sopra il facile"}</h2>
          <p className="d">Nelle ultime quattro settimane il {int(z.easy * 100)}% del tempo a battito facile{z.easy >= 0.8 ? ", in linea con il riferimento dell'80%." : ". Il riferimento è circa 80%: rallenta le corse facili."} La zona 3 conta per metà.</p>
          <div className="ritmo" role="img" aria-label={`Facile ${int(z.easy * 100)}%, medio ${int(z.mid * 100)}%, forte ${int(z.hard * 100)}%`}>
            {z.easy > 0.005 && <i style={{ flex: z.easy, background: "#5DB3A1" }} />}{z.mid > 0.005 && <i style={{ flex: z.mid, background: "var(--abete)" }} />}{z.hard > 0.005 && <i style={{ flex: z.hard, background: "var(--inchiostro)" }} />}
          </div>
          <ul className="leg"><li><i style={{ background: "#5DB3A1" }} /><b className="num">{int(z.easy * 100)}%</b> facile</li><li><i style={{ background: "var(--abete)" }} /><b className="num">{int(z.mid * 100)}%</b> medio</li><li><i style={{ background: "var(--inchiostro)" }} /><b className="num">{int(z.hard * 100)}%</b> forte</li></ul>
        </section>
      )}

      <section className="sez unita">
        <Link href="/attivita" className="riga"><div><p className="t">Storico</p><p className="d">Tutte le uscite, la settimana scorsa, dodici settimane, mappa</p></div><span /><Fr /></Link>
      </section>
      </div><div className="cb">
      <section className="polso" aria-label="I numeri della settimana">
        <div className="anelli">
          <Anello label="Chilometri" frac={w.done + w.todo > 0 ? w.done / (w.done + w.todo) : null} big={km1(w.done)} unit="km" sub={w.done + w.todo > 0 ? `di ${km1(w.done + w.todo)} previsti` : "nessun piano"} />
          <Anello label="Sedute" frac={sessions.length ? fatte / sessions.length : null} big={String(fatte)} unit={`su ${sessions.length}`} sub={saltate ? `${saltate} non ${saltate === 1 ? "fatta" : "fatte"}` : sessions.length - fatte > 0 ? `${sessions.length - fatte} da fare` : "tutte fatte"} />
          <Anello label="Tempo facile" frac={z ? z.easy : null} big={z ? int(z.easy * 100) : "–"} unit="%" sub="riferimento 80%" alert={!!z && !z.ok} />
        </div>
        <div className="dati">
          <Dato href="/allenamento" label="Dodici settimane di corsa" value={km1(weeks12[11])} unit="km" values={weeks12} avg={avg12} bars larga note={avg12 ? `questa settimana, media delle ultime quattro ${km1(avg12)}` : "questa settimana"} />
          <Dato label="Tempo in movimento" value={wTime > 0 ? hm(wTime) : "–"} note="corsa e montagna" />
          <Dato label="Dislivello" value={int(wGain)} unit="m" note="questa settimana" />
          <Dato label="Corsa più lunga" value={wLong > 0 ? km1(wLong) : "–"} unit={wLong > 0 ? "km" : undefined} note={w.pk ? `nel mese ${km1(w.pk.longest / 1000)} km` : "questa settimana"} />
          <Dato href="/piano" label="Settimana prossima" value={next.length ? km1(nextKm) : "–"} unit={next.length ? "km" : undefined} note={next.length ? `${next.length} ${next.length === 1 ? "seduta" : "sedute"}${nextLong ? `, lungo ${km1(Number(nextLong.km))}` : ""}` : "non ancora nel piano"} />
        </div>
      </section>

      </div></div>
    </>
  );
}

function Wrap({ oggi, children }: { oggi: boolean; children: React.ReactNode }) { return oggi ? <Link href="/v3">{children}</Link> : <div>{children}</div>; }
function conta(n: number): string { return ["zero", "una", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci"][n] ?? String(n); }
