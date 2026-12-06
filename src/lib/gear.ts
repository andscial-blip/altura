/**
 * Scarpe: chilometri totali letti da Strava e stato di usura. Funzioni pure, testate in tests/gear.test.ts.
 * Soglie prudenti per scarpe da corsa su strada: da 600 km l'ammortizzazione cala, a 800 km conviene cambiarle.
 */
export type Shoe = { id: string; name: string; km: number; last: string };
export type GearStore = { at: number; shoes: Shoe[] };
export const WARN_KM = 600, END_KM = 800;

export function shoeState(km: number): { level: "ok" | "warn" | "end"; text: string; pct: number } {
  const pct = Math.max(0, Math.min(100, (km / END_KM) * 100));
  if (km >= END_KM) return { level: "end", text: "da cambiare", pct };
  if (km >= WARN_KM) return { level: "warn", text: `ancora circa ${Math.round((END_KM - km) / 10) * 10} km`, pct };
  return { level: "ok", text: `ancora circa ${Math.round((END_KM - km) / 10) * 10} km`, pct };
}

/** Unisce le scarpe appena lette con quelle già note: i km sono quelli più recenti, l'ultimo uso è la data più recente. */
export function mergeShoes(prev: Shoe[], seen: Shoe[]): Shoe[] {
  const m = new Map(prev.map((s) => [s.id, s]));
  for (const s of seen) { const o = m.get(s.id); m.set(s.id, { ...s, last: o && o.last > s.last ? o.last : s.last, km: o && o.last > s.last ? o.km : s.km }); }
  return [...m.values()].sort((a, b) => b.last.localeCompare(a.last));
}
