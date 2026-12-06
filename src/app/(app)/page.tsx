import Link from "next/link";
import { activities, lastSyncs, periodActs, planned, syncHealth } from "@/lib/queries";
import { syncAlerts } from "@/lib/sync-health";
import { bodyData } from "@/lib/body-server";
import { progressData } from "@/lib/progress-server";
import { thumbs } from "@/lib/track";
import { peak } from "@/lib/training";
import { addDays, daysBetween, monday } from "@/lib/dates";
import { day, dec, dur, hm, int, paceS, SOURCE_LABEL, todayLocal } from "@/lib/fmt";
import { Card, Empty, Info, Num, TopBar } from "@/components/Head";
import { Horizon } from "@/components/Horizon";
import { GoalTrail, WeekBars } from "@/components/WeekBars";
import { ActCard, StructBar } from "@/components/Act";
import { CheckIn } from "@/components/CheckIn";
import { SignalRing } from "@/components/SignalRing";
import type { Context } from "@/lib/readiness";
import { Icon } from "@/components/Icon";
import { SyncOnOpen } from "@/components/SyncOnOpen";

export const dynamic = "force-dynamic";
const TYPE_LABEL: Record<string, string> = { facile: "Facile", qualita: "Qualità", lungo: "Lungo", gara: "Gara", test: "Test", forza: "Forza" };
const TYPE_COLOR: Record<string, string> = { facile: "var(--z2)", qualita: "var(--z4)", lungo: "var(--run)", gara: "var(--sun)", test: "var(--sun)", forza: "var(--str)" };
const RUN = ["run", "trail_run", "treadmill"];

/** Oggi: come sto e cosa faccio. Giudizio in alto, poi domanda del mattino, seduta, settimana, gara, ultima uscita. */
export default async function Oggi() {
  const today = todayLocal();
  const mon = monday(today);
  const [body, plan, recent, syncs, acts, prog, health] = await Promise.all([
    bodyData(today), planned(today, addDays(today, 200)), activities({ limit: 1 }), lastSyncs(), periodActs(addDays(today, -35)), progressData(today), syncHealth(),
  ]);
  const alerts = syncAlerts(health);
  const th = await thumbs(recent.map((a) => a.id));
  const { r } = body;

  const ser = (m: string, n = 14) => { const s = body.ser(m); const from = addDays(today, -n + 1); return Array.from({ length: n }, (_, i) => s.find((p) => p.day === addDays(from, i))?.value ?? null); };
  const hrv7 = (() => { const s = body.ser("hrv_night").filter((p) => p.day > addDays(today, -7)); return s.length >= 3 ? s.reduce((a, b) => a + b.value, 0) / s.length : null; })();
  const lo = body.last("hrv_baseline_low"), hi = body.last("hrv_baseline_high"), rhr = body.last("resting_hr"), sleep = body.last("sleep_s");

  const todays = plan.find((p) => p.day === today && p.state === "programmato") ?? null;
  const doneToday = acts.filter((a) => a.day === today && RUN.includes(a.sport));
  const runs = acts.filter((a) => RUN.includes(a.sport)).map((a) => ({ day: a.day, dist: a.dist }));
  const agenda = plan.filter((p) => p.state === "programmato" && p.day > today).slice(0, 3);
  // controllo picchi: la prossima seduta lunga in programma rispetto alla corsa più lunga dei 30 giorni prima
  const longNext = plan.find((p) => p.state === "programmato" && p.day >= today && p.day <= addDays(today, 7) && p.km && Number(p.km) >= 10);
  const pk = longNext ? peak(runs, longNext.day, Number(longNext.km) * 1000) : null;

  const weekDone = acts.filter((a) => a.day >= mon && RUN.includes(a.sport)).reduce((x, a) => x + a.dist, 0) / 1000;
  const weekPlan = plan.filter((p) => p.state === "programmato" && p.day >= today && p.day <= addDays(mon, 6) && !(p.day === today && doneToday.length)).reduce((x, p) => x + Number(p.km ?? 0), 0);
  const weekTot = weekDone + weekPlan;

  // carico della settimana: stessa regola di Coach e Allenamento (oltre il +30% sulla media delle 4 settimane precedenti)
  const kmIn = (from: string, to: string) => acts.filter((a) => RUN.includes(a.sport) && a.day >= from && a.day < to).reduce((x, a) => x + a.dist, 0) / 1000;
  const prev4 = [4, 3, 2, 1].map((k) => kmIn(addDays(mon, -7 * k), addDays(mon, -7 * (k - 1))));
  const avg4 = prev4.filter((x) => x > 0).length >= 3 ? prev4.reduce((a, b) => a + b, 0) / 4 : null;
  const loadPct = avg4 ? (weekTot / avg4 - 1) * 100 : null;
  const heavy = loadPct !== null && loadPct > 30;
  // seduta di oggi accorciata quanto basta a rientrare nel +30%, mai sotto i tre quarti
  const todayKm = todays?.km ? Number(todays.km) : null;
  const cutKm = heavy && avg4 && todayKm && todayKm >= 8 ? Math.max(Math.ceil(todayKm * 0.75), Math.round(todayKm - (weekTot - avg4 * 1.3))) : null;
  const shorter = cutKm !== null && todayKm !== null && cutKm < todayKm ? cutKm : null;
  // dati di recupero fermi: il giudizio lo dichiara
  const staleG = alerts.find((a) => a.source === "garmin") ?? null;
  const level = r.level === "verde" && heavy ? "giallo" : r.level;
  // titolo sull'azione di oggi; il motivo sta sotto
  const clean = (t: string) => t.replace(/\.$/, "");
  const headline = r.level === "rosso" ? (todays ? "Oggi recupera" : "Oggi riposo")
    : todays ? (shorter ? `${clean(todays.title)}: fermati a ${shorter} km` : `${clean(todays.title)}${level === "giallo" ? ", senza forzare" : ""}`)
    : doneToday.length ? "Fatto per oggi" : "Giorno di riposo";
  const why: string[] = [];
  if (staleG) why.push(`Garmin fermo${staleG.since ? ` dal ${staleG.since}` : ""}: recupero su dati vecchi`);
  if (heavy && avg4) why.push(`Carico della settimana +${int(loadPct!)}% sulla media (${int(weekTot)} km contro ${int(avg4)})`);
  why.push(clean(r.level === "rosso" ? `${r.title} ${r.advice}` : r.title));
  const g = prog.goal, fc = prog.goalFc;
  const wkNow = plan.find((p) => p.week && p.day >= today)?.week ?? null, wkTot = Math.max(0, ...plan.map((p) => p.week ?? 0));
  const planWk = wkNow && wkTot ? { cur: wkNow, tot: wkTot, p: Math.min(1, (wkNow - 1 + ((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7) / 7) / wkTot) } : null;
  const syncErr = syncs.filter((s) => s.status === "error" && !alerts.some((a) => a.source === s.source));

  return (
    <div className="stack-l">
      <section className="band-dark" data-level={level} aria-labelledby="oggi-h">
        <TopBar dark><SyncOnOpen variant="icon" /></TopBar>
        <div className="row between" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
          <p className="date" id="oggi-h">{day(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <span className="only-d"><SyncOnOpen variant="icon" /></span>
        </div>
        <h1 className="sr">Oggi</h1>
        <nav className="wk-days onnight" aria-label="Questa settimana nel diario">
          {Array.from({ length: 7 }, (_, k) => addDays(mon, k)).map((x) => {
            const has = acts.some((a) => a.day === x), fut = x > today;
            const label = `${day(x, { weekday: "long", day: "numeric", month: "long" })}${has ? ", con attività" : ""}`;
            const inner = <><small aria-hidden="true">{day(x, { weekday: "narrow" })}</small><b aria-hidden="true">{Number(x.slice(8))}</b><i className={has ? "on" : plan.some((p) => p.day === x && p.state === "programmato") ? "pl" : undefined} aria-hidden="true" /></>;
            return fut ? <span key={x} className="wd fut" aria-label={label}>{inner}</span> : <Link key={x} href={`/diario?g=${x}`} className="wd" aria-current={x === today ? "date" : undefined} aria-label={label}>{inner}</Link>;
          })}
        </nav>
        <div className="hero-wrap">
        <div className="hero">
          <Link href="/corpo" className={`ringlink${staleG ? " stale" : ""}`} aria-label="Apri Recupero"><SignalRing signals={r.signals} /></Link>
          <div className="hero-t">
            <p className="eyebrow">{staleG ? "Dati non aggiornati" : level === "verde" ? "Via libera" : level === "giallo" ? "Prudenza" : level === "rosso" ? "Recupero" : "In attesa dei dati"}</p>
            <p className="hero-h">{headline}</p>
            <ul className="hero-why">{why.map((w) => <li key={w}>{w}</li>)}</ul>
          </div>
        </div>
        <div className="vitals">
          {([["hrv", "Variabilità", hrv7 ? int(hrv7) : "–", "ms"], ["rhr", "Battito", rhr ? int(rhr.value) : "–", "bpm"], ["sleep", "Sonno", sleep ? hm(sleep.value) : "–", ""]] as const).map(([k, l, v, u]) => {
            const st = r.signals.find((x) => x.key === k)?.state ?? "na";
            return <div key={k}><span className="l">{l}</span><span className="v"><Num v={v} unit={u || undefined} /></span><span className={`s ${st}`}>{st === "ok" ? "nella norma" : st === "warn" ? "da tenere d'occhio" : "nessun dato"}</span></div>;
          })}
        </div>
        </div>
        {(alerts.filter((a) => a !== staleG).length > 0 || syncErr.length > 0) && (
          <Link href="/impostazioni" className="syncchip"><i aria-hidden="true" />{(() => { const n = [...alerts.filter((a) => a !== staleG).map((a) => a.label), ...syncErr.map((x) => SOURCE_LABEL[x.source])]; return `${n.join(" e ")} ${n.length > 1 ? "non si aggiornano" : "non si aggiorna"}`; })()}<span>Dettagli</span></Link>
        )}
        <details className="why">
          <summary>Da cosa dipende <Icon name="down" size={14} /></summary>
          <ul className="signals">
            {r.signals.map((s) => (
              <li key={s.key}>
                <span className={`ic ${s.state}`} aria-hidden="true">{s.state === "ok" ? "✓" : s.state === "warn" ? "!" : "–"}</span>
                <span><b style={{ fontWeight: 600 }}>{s.label}</b>: {s.text}</span>
                <span className="val">{s.value ?? ""}</span>
              </li>
            ))}
          </ul>
          {r.softened && <p className="note">Con il contesto che hai indicato ({r.context.join(", ")}) battito e variabilità cambiano anche senza fatica: il rosso diventa giallo.</p>}
          <p className="note"><Link href="/corpo">Andamento nel tempo in Recupero</Link></p>
        </details>
        <Horizon level={level} />
      </section>

      <div className="dash">
        <div className="col">
          <section className={`todaycard o1${todays ? "" : " rest"}`} aria-label="In programma oggi">
            {todays ? (
              <>
                <div className="tc-top"><div style={{ minWidth: 0 }}><p className="eyebrow">La seduta di oggi · {TYPE_LABEL[todays.type] ?? todays.type}</p>
                <h2>{todays.km ? `${dec(todays.km)} km` : TYPE_LABEL[todays.type] ?? "Seduta"}{todays.duration_min_s ? ` · ${hm(todays.duration_min_s)}–${hm(todays.duration_max_s)}` : ""}</h2></div><span className="tc-ic" aria-hidden="true"><Icon name={({ facile: "run", qualita: "quality", lungo: "run", gara: "race", test: "test", forza: "strength" } as Record<string, string>)[todays.type] ?? "run"} size={30} /></span></div>
                {todays.structure?.steps?.length ? <div className="tc-struct"><StructBar steps={todays.structure?.steps} /></div> : null}
                <Link href="/allenamento" className="tc-go">La seduta e la settimana <Icon name="next" size={16} /></Link>
              </>
            ) : doneToday.length ? (
              <>
                <p className="eyebrow">Oggi · fatto</p>
                <h2>{doneToday.map((a) => a.name ?? "Corsa").join(", ")}</h2>
                <Link href={`/attivita/${recent[0]?.id ?? ""}`} className="tc-go">Com&apos;è andata <Icon name="next" size={16} /></Link>
              </>
            ) : (
              <>
                <p className="eyebrow">Oggi</p>
                <h2>Giorno di riposo</h2>
                <p className="meta">Nessuna seduta Runna in programma.</p>
              </>
            )}
            {pk?.warn && longNext && (
              <p className="tc-warn"><Icon name="load" size={16} />{`${longNext.title} (${day(longNext.day, { weekday: "short", day: "numeric" })}) è ${int(pk.pct)}% più lungo della tua corsa più lunga del mese (${dec(pk.longest / 1000)} km): tienilo facile.`}</p>
            )}
          </section>

          {body.checkinAvailable && (
            <Card className="o2"><CheckIn compact feel={body.checkin?.feel ?? null} context={(body.checkin?.context ?? []) as Context[]} available weight={body.checkin?.weight ?? null} lastWeight={body.lastWeight} /></Card>
          )}

          <Card title="Questa settimana" icon="week" className="o4" aside={<Info title="Settimana"><p>Km di corsa fatti da lunedì (Garmin e Strava) più quelli ancora in programma su Runna fino a domenica.</p></Info>}>
            <div className="row between" style={{ alignItems: "baseline" }}>
              <span><Num v={dec(weekDone, 1)} unit="km fatti" /></span>
              <span className="note">{weekPlan > 0 ? `+ ${dec(weekPlan, 1)} in programma` : "nient'altro in programma"}</span>
            </div>
            <WeekBars days={Array.from({ length: 7 }, (_, k) => addDays(mon, k)).map((x) => ({ key: x, letter: day(x, { weekday: "narrow" }), today: x === today,
              done: acts.filter((a) => a.day === x && RUN.includes(a.sport)).reduce((s, a) => s + a.dist, 0) / 1000,
              plan: plan.filter((p) => p.day === x && p.state === "programmato").reduce((s, p) => s + Number(p.km ?? 0), 0) }))} />
            {agenda.length > 0 && (
              <ul className="agenda" aria-label="Prossime sedute" style={{ marginTop: 12 }}>
                {agenda.map((p) => {
                  const dd = daysBetween(today, p.day);
                  return (
                    <li key={p.key} style={{ borderLeftColor: TYPE_COLOR[p.type] ?? "var(--z2)" }}>
                      <div style={{ minWidth: 0 }}><div className="t">{p.title}</div><div className="note">{TYPE_LABEL[p.type] ?? p.type}</div></div>
                      <div className="when"><span className="mono">{day(p.day, { weekday: "short", day: "numeric" })}</span><span className="badge">{dd === 1 ? "domani" : `tra ${dd} gg`}</span></div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="col">
          {g ? (
            <section className="card goal o3" aria-label={`Gara: ${g.name}`}>
              <div className="goalhead">
                <div style={{ minWidth: 0 }}>
                  <p className="eyebrow">{day(g.date, { day: "numeric", month: "long" })}</p>
                  <h2>{g.name}</h2>
                </div>
                <div className="count"><Num v={String(g.daysLeft)} unit={g.daysLeft === 1 ? "giorno" : "giorni"} /></div>
              </div>
              {fc ? (
                <>
                  <div className="goalnums">
                    <div><span className="l">Stima di oggi</span><span className="v">{dur(Math.round(fc.s / 10) * 10)}</span></div>
                    <div><span className="l">Obiettivo</span><span className="v">{dur(g.target)}</span></div>
                  </div>
                  <p className="note">{fc.gap <= 0 ? "In linea con l'obiettivo" : `${dur(fc.gap)} sopra l'obiettivo (${int(fc.perKm)} s/km)`} · forbice {dur(Math.round(fc.lo / 60) * 60)}–{dur(Math.round(fc.hi / 60) * 60)} · affidabilità {fc.confidence}</p>
                </>
              ) : <p className="note" style={{ marginTop: 10 }}>Nessuna gara o test negli ultimi 12 mesi: la stima arriva con il primo test.</p>}
              {planWk && <GoalTrail p={planWk.p} left="Inizio" mid={`Settimana ${planWk.cur} di ${planWk.tot}`} right="Gara" />}
              <div className="row between note" style={{ marginTop: 10 }}>
                <span>{prog.nextTest ? `Prossimo test: ${day(prog.nextTest.date, { day: "numeric", month: "short" })}` : `Ritmo obiettivo ${paceS(g.target ? g.target / (g.distM / 1000) : null)} /km`}</span>
                <Link href="/gara">Progressi</Link>
              </div>
            </section>
          ) : (
            <Card title="Gara" icon="race" className="o3"><Empty inline icon="race" title="Nessuna gara in programma" text="Le gare arrivano da Runna; puoi aggiungerne una in Progressi." action={{ href: "/gara", label: "Vai a Progressi" }} /></Card>
          )}

          <section className="o5" aria-labelledby="ult-h">
            <div className="row between" style={{ marginBottom: 10 }}><h2 id="ult-h" style={{ fontSize: "1rem" }}>Ultima uscita</h2><Link href="/attivita" className="note">Tutte</Link></div>
            {recent.length ? <ActCard a={recent[0]} path={th[recent[0].id]} />
              : <div className="card"><Empty icon="activity" title="Ancora nessuna attività" text="Collega Garmin o Strava: le uscite compaiono qui dopo la prima sincronizzazione." action={{ href: "/impostazioni", label: "Collegamenti" }} /></div>}
          </section>
        </div>
      </div>
    </div>
  );
}
