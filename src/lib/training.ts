/**
 * Allenamento: volume settimanale, ripartizione dell'intensità e controllo dei picchi. Funzioni pure (tests/training.test.ts).
 * - Volume: questa settimana rispetto alla media delle 4 precedenti (al posto dell'ACWR, criticato in letteratura: Impellizzeri 2020).
 * - Intensità: tempo nelle zone Garmin (predefinite sulla FC massima). Facile = Z1–Z3, cioè sotto circa l'80% della massima,
 *   dove sta la soglia aerobica della maggior parte degli amatori; medio = Z4; duro = Z5. Riferimento: circa 80% facile (Seiler 2010).
 * - Picchi: una corsa più lunga del 10% rispetto alla più lunga degli ultimi 30 giorni è associata a più infortuni
 *   (coorte di 5.205 runner Garmin, BJSM 2025).
 */
const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export type ZoneRow = { day: string; z: number[] };      // secondi nelle 5 zone

export function intensity(rows: ZoneRow[]) {
  const t = [0, 0, 0, 0, 0];
  for (const r of rows) r.z.forEach((v, k) => { t[k] += Number(v) || 0; });
  const tot = t.reduce((a, b) => a + b, 0);
  if (tot < 600) return null;
  // la zona 3 Garmin sta a cavallo della soglia aerobica: conta per metà facile e per metà media
  const easy = (t[0] + t[1] + t[2] / 2) / tot, mid = (t[2] / 2 + t[3]) / tot, hard = t[4] / tot;
  const verdict = easy >= 0.8 ? "in linea con l'80/20" : easy >= 0.7 ? "un po' più intenso del riferimento" : "molto tempo sopra la soglia aerobica";
  return { easy, mid, hard, tot, ok: easy >= 0.7, verdict };
}

export type Run = { day: string; dist: number };

/** Controllo picchi: la seduta (fatta o in programma) rispetto alla corsa più lunga dei 30 giorni precedenti. */
export function peak(runs: Run[], day: string, distM: number) {
  const prev = runs.filter((r) => r.day < day && r.day >= addDays(day, -30));
  const longest = prev.reduce((m, r) => Math.max(m, r.dist), 0);
  if (!longest) return null;
  const pct = (distM / longest - 1) * 100;
  return { longest, pct, warn: pct > 10 };
}

/** Volume della settimana in corso rispetto alla media delle 4 settimane precedenti. */
export function weekChange(weeksKm: number[]) {
  if (weeksKm.length < 5) return null;
  const cur = weeksKm[weeksKm.length - 1];
  const prev = weeksKm.slice(-5, -1);
  const avg = prev.reduce((a, b) => a + b, 0) / 4;
  if (!avg) return null;
  return { cur, avg, pct: (cur / avg - 1) * 100 };
}

/**
 * Carico della settimana: un solo calcolo per Oggi, Coach e Allenamento, così dicono la stessa cosa.
 * Pesante oltre il +30% dei km previsti sulla media delle 4 settimane precedenti. Si accorciano prima i facili:
 * la corsa facile di oggi (da 6 km in su) scende quanto basta a rientrare, mai sotto il 70% e solo se il taglio è di almeno 2 km.
 * Il lungo si accorcia solo se è un picco (oltre il +10% della corsa più lunga dei 30 giorni prima); le sedute di qualità non si toccano.
 */
export function loadAdvice(i: { doneKm: number; plannedKm: number; avg4: number | null; todayKm: number | null; todayType?: string | null; peakPct?: number | null }) {
  const none = { pct: null as number | null, heavy: false, cutTo: null as number | null, keep: false, text: null as string | null };
  if (!i.avg4 || i.avg4 <= 0) return none;
  const tot = i.doneKm + i.plannedKm, pct = (tot / i.avg4 - 1) * 100, heavy = pct > 30;
  if (!heavy) return { ...none, pct };
  const km = i.todayKm ?? 0, excess = tot - i.avg4 * 1.3, type = i.todayType ?? "facile";
  let cutTo: number | null = null, keep = false;
  // un taglio sotto i 2 km non cambia nulla: meglio nessun avviso che un consiglio irrilevante
  const cut = (floor: number, target: number) => { const c = Math.max(Math.ceil(km * floor), Math.round(target)); return km - c >= 2 ? c : null; };
  if (type === "lungo") {
    // il lungo è la seduta chiave: si tocca solo se è un picco (oltre il +10% della corsa più lunga del mese), e fino a quel limite
    if (i.peakPct != null && i.peakPct > 10) cutTo = cut(0.75, (km / (1 + i.peakPct / 100)) * 1.1);
    keep = cutTo === null && km > 0;
  } else if (["qualita", "test", "gara"].includes(type)) keep = km > 0;
  else if (km >= 6) cutTo = cut(0.7, km - excess);
  const text = cutTo ? `Oggi fermati a ${cutTo} km invece di ${Math.round(km)}.` : keep && type === "lungo" ? "Il lungo resta intero: accorcia i facili dei prossimi giorni." : "Accorcia una o due uscite facili.";
  return { pct, heavy, cutTo, keep, text };
}
