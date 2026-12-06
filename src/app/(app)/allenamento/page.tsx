import Link from "next/link";
import { Suspense } from "react";
import { periodActs, planned, zoneRows } from "@/lib/queries";
import { intensity, peak, weekChange } from "@/lib/training";
import { addDays, monday } from "@/lib/dates";
import { day, dec, hm, int, todayLocal } from "@/lib/fmt";
import { StackBars } from "@/components/charts";
import { getSetting } from "@/lib/db";
import { END_KM, shoeState, type GearStore } from "@/lib/gear";
import { WeekBars } from "@/components/WeekBars";
import { Hero, Card, Head, Info, Legend, Verdict } from "@/components/Head";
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
  const loadPct = avg4 ? ((runKm + todoKm) / avg4 - 1) * 100 : null;
  const heavy = loadPct !== null && loadPct > 30;
  const issues = [heavy ? "carico" : null, all4 && !all4.ok ? "intensità" : null, pk?.warn ? "lungo" : null, missed.length ? "sedute saltate" : null].filter(Boolean);
  const level = issues.length === 0 ? "verde" : "giallo";
  const title = issues.length === 0
    ? `Settimana in linea: ${dec(runKm, 1)} km fatti${todoKm ? `, ${dec(todoKm, 1)} ancora in programma` : ""}.`
    : pk?.warn ? `Attenzione al lungo: +${int(pk.pct)}% sulla corsa più lunga del mese.` : all4 && !all4.ok ? `Molta intensità: ${int(all4.easy * 100)}% del tempo facile (riferimento circa 80%). Rallenta i facili.` : `${missed.length} ${missed.length === 1 ? "seduta saltata" : "sedute saltate"} questa settimana.`;

  return (
    <div className="stack-l">
      <Hero icon="activity" level={level} eyebrow={curWeek && planWeeks ? `Allenamento · settimana ${curWeek} di ${planWeeks}` : "Allenamento"}
        title={issues.length === 0 ? "Settimana in linea" : heavy ? "Carico in salita" : pk?.warn ? "Attenzione al lungo" : all4 && !all4.ok ? "Troppa intensità" : missed.length === 1 ? "Una seduta saltata" : `${missed.length} sedute saltate`}
        sub={issues.length === 0
          ? (wc ? `Settimana scorsa ${dec(wc.cur, 0)} km di corsa, ${wc.pct >= 0 ? "+" : "−"}${int(Math.abs(wc.pct))}% sulla media delle 4 precedenti.` : undefined)
          : heavy ? `Questa settimana arrivi a ${int(runKm + todoKm)} km, +${int(loadPct!)}% sulla media delle 4 precedenti (${int(avg4!)} km): accorcia una o due uscite facili.`
          : pk?.warn ? `Il prossimo lungo è +${int(pk.pct)}% sulla corsa più lunga del mese: tienilo facile.` : all4 && !all4.ok ? `${int(all4.easy * 100)}% del tempo a intensità facile, il riferimento è circa 80%: rallenta i facili.` : "Le trovi qui sotto, segnate come non fatte."}
        stats={[
          { label: "Fatti", value: dec(runKm, 1), unit: "km" },
          { label: "In programma", value: dec(todoKm, 1), unit: "km" },
          { label: "Tempo facile", value: all4 ? int(all4.easy * 100) : "–", unit: all4 ? "%" : undefined, note: all4 ? (all4.ok ? "in linea con 80/20" : "sotto l'80%") : "nessun dato", state: all4 ? (all4.ok ? "ok" : "warn") : "na" },
        ]}>
        <WeekBars days={Array.from({ length: 7 }, (_, k) => addDays(mon, k)).map((x) => ({ key: x, letter: day(x, { weekday: "narrow" }), today: x === today,
          done: doneWeek.filter((a) => a.day === x && RUN.includes(a.sport)).reduce((s, a) => s + a.dist, 0) / 1000,
          plan: week.filter((p) => p.day === x && p.state === "programmato").reduce((s, p) => s + Number(p.km ?? 0), 0) }))} />
      </Hero>

      <div className="grid g2">
        <Card title="Questa settimana" icon="calendar" aside={<Link href="/piano">Calendario</Link>}>
          {week.length || doneWeek.length ? (
            <ul className="agenda" aria-label="Sedute della settimana">
              {week.map((p) => {
                const done = p.state === "completato" || (p.completed_activity && p.state !== "programmato");
                const miss = p.state === "programmato" && p.day < today;
                return (
                  <li key={p.key} style={{ borderLeftColor: done ? "var(--good)" : miss ? "var(--warn)" : "var(--line)" }}>
                    <div style={{ minWidth: 0 }}>
                      <div className="t">{p.completed_activity ? <Link href={`/attivita/${p.completed_activity}`}>{p.title}</Link> : p.title}</div>
                      <div className="note">{TYPE_LABEL[p.type] ?? p.type}{p.km && !/\d\s?km/i.test(p.title) ? ` · ${dec(p.km)} km` : ""}</div>
                    </div>
                    <div className="when">
                      <span className="mono">{day(p.day, { weekday: "short", day: "numeric" })}</span>
                      <span className={`badge ${done ? "ok" : miss ? "warn" : p.day === today ? "warn" : ""}`}>{done ? "fatta" : miss ? "non fatta" : p.day === today ? "oggi" : "da fare"}</span>
                    </div>
                  </li>
                );
              })}
              {doneWeek.filter((a) => !week.some((p) => p.completed_activity === a.id)).map((a) => (
                <li key={a.id} style={{ borderLeftColor: "var(--good)" }}>
                  <div style={{ minWidth: 0 }}><div className="t"><Link href={`/attivita/${a.id}`}>{a.name ?? "Uscita"}</Link></div><div className="note">{KIND_LABEL[KIND(a.sport)]} · {dec(a.dist / 1000)} km · {hm(a.time)}</div></div>
                  <div className="when"><span className="mono">{day(a.day, { weekday: "short", day: "numeric" })}</span><span className="badge ok">fuori piano</span></div>
                </li>
              ))}
            </ul>
          ) : <p className="muted">Nessuna seduta questa settimana.</p>}
          {pk && nextLong && (
            <p className={pk.warn ? "alert" : "note"} style={{ marginTop: 10 }}>
              {pk.warn ? <Icon name="load" size={16} /> : null}
              {`Prossimo lungo: ${nextLong.title}, ${day(nextLong.day, { weekday: "short", day: "numeric" })}. ${pk.warn ? `È ${int(pk.pct)}% più lungo della corsa più lunga degli ultimi 30 giorni (${dec(pk.longest / 1000)} km): oltre il +10% il rischio di infortunio sale, tienilo facile.` : `Entro il +10% rispetto alla corsa più lunga del mese (${dec(pk.longest / 1000)} km).`}`}
            </p>
          )}
        </Card>

        <Card title="Intensità" icon="heart" aside={<Info title="Facile, medio, duro"><p>Tempo nelle zone di battito Garmin, che di base sono calcolate sulla FC massima: facile = zone 1–3 (sotto circa l&apos;80% della massima, dove sta la soglia aerobica della maggior parte degli amatori), medio = zona 4, duro = zona 5.</p><p>Per chi prepara una mezza il riferimento è circa l&apos;80% del tempo facile (Seiler 2010). Il caldo alza il battito a parità di passo: in Madagascar parte del «medio» è dovuto alla temperatura, e la soluzione è rallentare i facili, non ignorarli.</p></Info>}>
          {all4 ? (
            <>
              <p style={{ fontWeight: 600 }}>{int(all4.easy * 100)}% facile nelle ultime 4 settimane: {all4.verdict}.</p>
              <div className="stack" style={{ marginTop: 12, gap: 8 }}>
                {perWeek.map(({ w, r }) => (
                  <div key={w} className="row" style={{ flexWrap: "nowrap", gap: 10 }}>
                    <span className="note mono" style={{ width: 52, flex: "none" }}>{day(w, { day: "numeric", month: "short" })}</span>
                    {r ? <div className="ibar" style={{ flex: 1 }} role="img" aria-label={`Settimana del ${day(w, { day: "numeric", month: "short" })}: ${int(r.easy * 100)}% facile, ${int(r.mid * 100)}% medio, ${int(r.hard * 100)}% duro`}>
                      <i className="e" style={{ width: `${r.easy * 100}%` }} /><i className="m" style={{ width: `${r.mid * 100}%` }} /><i className="h" style={{ width: `${r.hard * 100}%` }} />
                    </div> : <span className="note" style={{ flex: 1 }}>nessuna corsa con battito</span>}
                    <span className="note mono" style={{ width: 76, textAlign: "right", flex: "none" }}>{r ? `${int(r.easy * 100)} · ${int(r.mid * 100)} · ${int(r.hard * 100)}` : ""}</span>
                  </div>
                ))}
              </div>
              <Legend items={[{ label: "Facile %", color: "var(--z2)" }, { label: "Medio %", color: "var(--z3)" }, { label: "Duro", color: "var(--z4)" }]} />
            </>
          ) : <p className="muted">Servono corse con il battito registrato da Garmin.</p>}
        </Card>
      </div>

      <Card title="Volume, ultime 12 settimane" icon="chart" aside={<Info title="Volume"><p>Ore di attività per settimana, divise per tipo. La montagna conta a tempo, non nei km di corsa.</p><p>Il confronto settimanale usa i km di corsa dell&apos;ultima settimana completa contro la media delle 4 precedenti, al posto del rapporto carico acuto/cronico (ACWR), criticato in letteratura.</p></Info>}>
        <StackBars cats={weeks} stacks={stacks} fmt={(v) => dec(v, 1)} unit="h" height={140} label="Ore di attività per settimana e per tipo" catLabel={(w) => day(w, { day: "numeric", month: "short" })} highlight={11} />
        <Legend items={stacks.map((s) => ({ label: s.name, color: s.color }))} />
      </Card>

      {shoes.length > 0 && (
        <Card title="Scarpe" icon="steps" aside={<Info title="Scarpe"><p>Chilometri totali che Strava attribuisce a ogni scarpa: contano solo le uscite a cui la scarpa è assegnata su Strava.</p><p>Riferimento prudente per scarpe da strada: da 600 km l&apos;ammortizzazione cala, verso gli 800 km conviene cambiarle. Peso, appoggio e fondo spostano la soglia.</p></Info>}>
          <ul className="shoes">
            {shoes.map((x) => { const st = shoeState(x.km); return (
              <li key={x.id}>
                <div className="row between"><b>{x.name}</b><span className={`badge ${st.level === "ok" ? "ok" : st.level === "warn" ? "warn" : "bad"}`}>{st.text}</span></div>
                <div className="shoebar" role="img" aria-label={`${int(x.km)} km su ${END_KM}`}><i className={st.level} style={{ width: `${st.pct}%` }} /></div>
                <p className="note"><span className="mono">{int(x.km)} km</span> · ultimo uso {day(x.last, { day: "numeric", month: "short" })}</p>
              </li>
            ); })}
          </ul>
        </Card>
      )}

      <Suspense fallback={<Card title="Percorsi ricorrenti" icon="map"><div className="skel" style={{ height: 160 }} aria-label="Caricamento dei percorsi" /></Card>}>
        <RecurringRoutes />
      </Suspense>

      <nav className="subnav" aria-label="Altro dell'allenamento">
        <Link href="/attivita"><Icon name="activity" size={18} /><span>Tutte le attività<small>elenco, ricerca, filtri</small></span></Link>
        <Link href="/piano"><Icon name="calendar" size={18} /><span>Calendario Runna<small>5 settimane e oltre</small></span></Link>
        <Link href="/mappa"><Icon name="map" size={18} /><span>Mappa<small>dove ti alleni</small></span></Link>
      </nav>
    </div>
  );
}
