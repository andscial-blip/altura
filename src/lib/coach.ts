/**
 * Coach a regole (Altura 2.0, prima versione): risposte a domande fisse costruite solo sui dati presenti.
 * Ogni risposta dichiara i dati su cui si basa; quando mancano lo dice, senza stimare. Non è un parere medico.
 * Funzioni pure, testate in tests/coach.test.ts.
 */
export type Level = "verde" | "giallo" | "rosso" | "na";
export type Answer = { key: string; q: string; level: Level; a: string; why: string[]; href?: { url: string; label: string } };

/** Ore decimali come "7 h 30", lo stesso formato usato in tutta l'app. */
export const hmH = (h: number) => { const t = Math.round(h * 60); return `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, "0")}`; };
const n0 = (v: number) => Math.round(v).toLocaleString("it-IT");
const n1 = (v: number) => v.toLocaleString("it-IT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const hms = (s: number) => { const x = Math.round(s); const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), ss = x % 60; return `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`; };

export type CoachInput = {
  readiness: { level: Level; title: string; advice: string; signals: { label: string; state: "ok" | "warn" | "na"; text: string; value: string | null }[] };
  staleSources: string[];                                    // fonti ferme (es. "Garmin")
  week: { doneKm: number; plannedKm: number; avg4: number | null; lastFull: { cur: number; pct: number } | null; advice?: string | null };
  peak: { title: string; pct: number; warn: boolean } | null;
  intensity: { easy: number; ok: boolean } | null;
  trend: { dir: "su" | "giu" | "stabile"; pct: number } | null;
  goal: { name: string; days: number; target: number | null; estimate: number | null; lo: number | null; hi: number | null; confidence: string | null; anchorAgeDays: number | null } | null;
  test: { name: string; days: number } | null;
  next: { day: string; title: string; hard: boolean }[];     // prossime sedute, in ordine
};

export function coach(i: CoachInput): Answer[] {
  const out: Answer[] = [];
  const stale = i.staleSources.length ? `Attenzione: ${i.staleSources.join(" e ")} non si ${i.staleSources.length > 1 ? "aggiornano" : "aggiorna"}, il giudizio usa dati parziali.` : null;

  // 1. recupero
  const sig = i.readiness.signals.filter((s) => s.state !== "na").map((s) => `${s.label}: ${s.value ?? "–"} (${s.text})`);
  out.push({ key: "recupero", q: "Come sto oggi?", level: i.readiness.level, a: `${i.readiness.title}${i.week.advice && i.readiness.level !== "rosso" ? ` ${i.week.advice}` : ` ${i.readiness.advice}`}`,
    why: [...(sig.length ? sig : ["Nessun segnale di recupero disponibile oggi."]), ...(stale ? [stale] : [])], href: { url: "/corpo", label: "Recupero" } });

  // 2. carico
  const tot = i.week.doneKm + i.week.plannedKm;
  if (i.week.avg4 && i.week.avg4 > 0) {
    const pct = (tot / i.week.avg4 - 1) * 100;
    const level: Level = pct > 30 || i.peak?.warn ? "giallo" : "verde";
    const a = pct > 30
      ? `Sì: questa settimana arrivi a ${n1(tot)} km, +${n0(pct)}% sulla media delle 4 precedenti (${n0(i.week.avg4)} km). ${i.week.advice ?? "Accorcia una o due uscite facili."}`
      : pct < -30 ? `No, anzi: ${n0(tot)} km contro una media di ${n0(i.week.avg4)}. Va bene se è una settimana di scarico.`
      : `No: ${n0(tot)} km previsti, ${pct >= 0 ? "+" : "−"}${n0(Math.abs(pct))}% sulla media delle 4 settimane precedenti (${n0(i.week.avg4)} km).`;
    const why = [`Fatti finora ${n1(i.week.doneKm)} km, ancora in programma ${n1(i.week.plannedKm)} km.`];
    if (i.peak) why.push(i.peak.warn ? `Lungo «${i.peak.title}»: +${n0(i.peak.pct)}% sulla corsa più lunga degli ultimi 30 giorni (oltre il +10% il rischio di infortunio sale).` : `Lungo «${i.peak.title}»: entro il +10% sulla corsa più lunga del mese.`);
    out.push({ key: "carico", q: "Sto aumentando troppo il carico?", level, a, why, href: { url: "/allenamento", label: "Allenamento" } });
  } else out.push({ key: "carico", q: "Sto aumentando troppo il carico?", level: "na", a: "Servono almeno 4 settimane di corse registrate per rispondere.", why: [] });

  // 3. intensità
  if (i.intensity) out.push({ key: "intensita", q: "Corro abbastanza piano nei giorni facili?", level: i.intensity.ok ? "verde" : "giallo",
    a: i.intensity.ok ? `Sì: nelle ultime 4 settimane il ${n0(i.intensity.easy * 100)}% del tempo è stato a intensità facile.` : `Non abbastanza: solo il ${n0(i.intensity.easy * 100)}% del tempo a intensità facile, contro un riferimento di circa l'80%. Rallenta le corse facili.`,
    why: ["Tempo nelle zone di battito di Garmin: facile = zone 1–3. Con il caldo il battito sale e la quota facile si abbassa anche a parità di passo."], href: { url: "/allenamento", label: "Intensità" } });
  else out.push({ key: "intensita", q: "Corro abbastanza piano nei giorni facili?", level: "na", a: "Mancano le zone di battito delle ultime corse (arrivano da Garmin).", why: stale ? [stale] : [] });

  // 4. tendenza
  if (i.trend) out.push({ key: "tendenza", q: "Sto migliorando?", level: i.trend.dir === "giu" ? "giallo" : "verde",
    a: i.trend.dir === "su" ? `Sì: a parità di luogo fai il ${n1(Math.abs(i.trend.pct))}% di metri in più per battito rispetto al primo mese con dati.` : i.trend.dir === "giu" ? `In calo del ${n1(Math.abs(i.trend.pct))}% (metri per battito a parità di luogo, ultimo mese contro il primo con dati). Caldo e stanchezza pesano: guarda la pagina Forma.` : "Stabile: metri per battito in linea con il primo mese con dati, a parità di luogo.",
    why: ["Solo corse all'aperto con GPS da 4 km in su; i tapis roulant sono esclusi.", "È una tendenza, non una misura della forma: non tiene conto di temperatura e quota."], href: { url: "/gara", label: "Progressi" } });
  else out.push({ key: "tendenza", q: "Sto migliorando?", level: "na", a: "Poche corse all'aperto nelle ultime settimane per calcolare la tendenza.", why: ["I tapis roulant sono esclusi: la distanza è stimata dall'orologio."] });

  // 5. obiettivo
  if (i.goal && i.goal.estimate && i.goal.target) {
    const gap = i.goal.estimate - i.goal.target;
    const sure = i.goal.hi !== null && i.goal.hi <= i.goal.target && i.goal.confidence !== "bassa";   // tutta la forbice sotto l'obiettivo, riferimento recente
    const level: Level = gap <= 0 ? (sure ? "verde" : "giallo") : gap / i.goal.target <= 0.03 ? "giallo" : "rosso";
    const old = (i.goal.anchorAgeDays ?? 0) > 150;
    out.push({ key: "obiettivo", q: `Arrivo all'obiettivo di ${i.goal.name}?`, level,
      a: gap <= 0 ? (sure ? `Sì: la stima è ${hms(i.goal.estimate)}, sotto l'obiettivo di ${hms(i.goal.target)} anche nel caso peggiore.` : `Forse: la stima è ${hms(i.goal.estimate)}, sotto l'obiettivo di ${hms(i.goal.target)}, ma ${i.goal.confidence === "bassa" ? "il riferimento è vecchio" : "l'obiettivo è dentro il margine"}. Serve un test recente.`) : `Mancano ${n0(gap / 60) === "0" ? `${n0(gap)} secondi` : `${Math.floor(gap / 60)}:${String(Math.round(gap % 60)).padStart(2, "0")}`}: stima ${hms(i.goal.estimate)}, obiettivo ${hms(i.goal.target)}, ${i.goal.days} giorni alla gara.`,
      why: [`Forbice ${i.goal.lo ? hms(i.goal.lo) : "–"}–${i.goal.hi ? hms(i.goal.hi) : "–"}, affidabilità ${i.goal.confidence ?? "–"}.`,
        ...(old ? [`La stima si basa su una gara di ${Math.round((i.goal.anchorAgeDays ?? 0) / 30)} mesi fa: un test recente la renderebbe attendibile.`] : []),
        ...(i.test ? [`Prossimo test: ${i.test.name}, tra ${i.test.days} giorni.`] : [])], href: { url: "/gara", label: "Stima e obiettivo" } });
  } else out.push({ key: "obiettivo", q: "Arrivo all'obiettivo?", level: "na", a: i.goal ? "Serve una gara o un test degli ultimi 12 mesi per stimare il tempo." : "Nessun obiettivo attivo.", why: [] });

  // 6. prossimi giorni
  if (i.next.length) {
    const hard = i.next.find((s) => s.hard);
    const cautious = i.readiness.level === "rosso" || (i.readiness.level === "giallo" && hard && hard === i.next[0]);
    out.push({ key: "prossimi", q: "Cosa faccio nei prossimi giorni?", level: cautious ? "giallo" : "verde",
      a: `${i.next.slice(0, 3).map((s) => s.title).join(", poi ")}.${cautious ? " Con i segnali di oggi, la prossima seduta dura falla solo se ti senti bene; altrimenti trasformala in corsa facile." : hard ? ` La prossima seduta impegnativa è «${hard.title}»: arrivaci riposato.` : " Solo corse facili: tienile davvero facili."}`,
      why: ["Sedute dal piano Runna; il consiglio dipende dal semaforo del recupero di oggi."], href: { url: "/piano", label: "Calendario" } });
  }
  return out;
}

/** Riepilogo di una giornata del diario: frasi costruite solo sui dati presenti. */
export function daySummary(d: { acts: { sport: string; km: number; min: number; load: number | null }[]; planned: { title: string; state: string }[]; sleepH: number | null; rhr: number | null; rhrAvg: number | null; hrv: number | null; hrvLo: number | null; feel: number | null; isPast: boolean }): string[] {
  const out: string[] = [];
  if (d.acts.length) {
    const km = d.acts.reduce((s, a) => s + a.km, 0), min = Math.round(d.acts.reduce((s, a) => s + a.min, 0));
    const load = d.acts.every((a) => a.load !== null) ? d.acts.reduce((s, a) => s + (a.load ?? 0), 0) : null;
    out.push(`${d.acts.length === 1 ? "Un'attività" : `${d.acts.length} attività`}: ${km >= 0.5 ? `${n1(km)} km in ` : ""}${Math.floor(min / 60) ? `${Math.floor(min / 60)} h ` : ""}${min % 60} min${load !== null ? `, carico ${n0(load)}` : ""}.`);
  } else if (d.isPast) out.push("Nessuna attività registrata.");
  const missed = d.planned.filter((p) => p.state === "programmato");
  if (d.isPast && missed.length) out.push(`In programma e non svolta: ${missed.map((p) => `«${p.title}»`).join(", ")}.`);
  if (d.sleepH !== null) out.push(d.sleepH < 6 ? `Sonno corto: ${hmH(d.sleepH)}.` : `Sonno ${hmH(d.sleepH)}.`);
  if (d.rhr !== null && d.rhrAvg !== null && d.rhr - d.rhrAvg >= 5) out.push(`Battito a riposo ${n0(d.rhr)}, +${n0(d.rhr - d.rhrAvg)} sulla media dei 30 giorni prima.`);
  if (d.hrv !== null && d.hrvLo !== null && d.hrv < d.hrvLo) out.push(`Variabilità notturna ${n0(d.hrv)} ms, sotto la tua fascia.`);
  if (d.feel !== null && d.feel <= 2) out.push("Ti sentivi stanco.");
  return out;
}
