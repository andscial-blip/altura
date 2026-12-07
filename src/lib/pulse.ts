import { addDays } from "@/lib/dates";

export type Pt = { day: string; value: number };
export type Pulse = { last: number | null; lastDay: string | null; fresh: boolean; avg: number | null; spark: (number | null)[] };

/**
 * Riassunto di una misura giornaliera per le tessere: ultimo valore (e di che giorno è), media dei 30 giorni
 * precedenti a quel valore (almeno 7 giorni, altrimenti vuota) e gli ultimi `n` giorni allineati al calendario.
 */
export function pulse(series: Pt[], today: string, n = 14): Pulse {
  const s = series.filter((p) => p.day <= today).sort((a, b) => a.day.localeCompare(b.day));
  const lastP = s[s.length - 1] ?? null;
  const from = addDays(today, -(n - 1));
  const by = new Map(s.map((p) => [p.day, p.value]));
  const spark = Array.from({ length: n }, (_, i) => by.get(addDays(from, i)) ?? null);
  if (!lastP) return { last: null, lastDay: null, fresh: false, avg: null, spark };
  const prev = s.filter((p) => p.day < lastP.day && p.day >= addDays(lastP.day, -30)).map((p) => p.value);
  const avg = prev.length >= 7 ? prev.reduce((a, v) => a + v, 0) / prev.length : null;
  return { last: lastP.value, lastDay: lastP.day, fresh: lastP.day === today, avg, spark };
}
