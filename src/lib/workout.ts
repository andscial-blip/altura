/**
 * La seduta del giorno come "gradoni": blocchi larghi quanto i chilometri e alti quanto l'intensità,
 * con la parte tolta quando Altura consiglia di accorciare. Funzioni pure, testate in tests/workout.test.ts.
 */
export type Step = { kind?: string; m?: number; s?: number | null; pace?: number; limit?: number };
export type Block = { km: number; label: string; level: 0 | 1 | 2 | 3; cut?: boolean };

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const kmTxt = (k: number) => (Math.abs(k - Math.round(k)) < 0.05 ? String(Math.round(k)) : k.toFixed(1).replace(".", ","));

/** Titolo breve per la frase del giorno: "Lungo di 16 km", "Facile di 10 km"; per le sedute di qualità resta il nome di Runna. */
export function shortTitle(type: string, km: number | null, title: string): string {
  const k = km ? `${kmTxt(km)} km` : null;
  if (type === "lungo") return k ? `Lungo di ${k}` : "Lungo";
  if (type === "facile") return k ? `Facile di ${k}` : "Corsa facile";
  return title.replace(/\.$/, "");
}

export function blocks(steps: Step[]): Block[] {
  const out: (Block & { key: string; reps: number; unit: string })[] = [];
  for (const st of steps) {
    const km = st.m ? st.m / 1000 : (st.s ?? 0) / (st.pace ?? 330);
    const last = out[out.length - 1];
    if (st.kind === "rest") { if (last) last.km += km; continue; }
    const work = st.kind === "work";
    const level: Block["level"] = work ? (st.pace ? (st.pace <= 275 ? 3 : 2) : 3) : st.kind === "float" ? 1 : 0;
    const unit = st.m ? (st.m >= 1000 ? `${kmTxt(st.m / 1000)} km` : `${st.m} m`) : `${st.s ?? 0} s`;
    const key = work ? `w|${st.m ?? ""}|${st.s ?? ""}|${st.pace ?? ""}` : `e|${level}`;
    if (last && last.key === key) { last.km += km; last.reps += 1; continue; }
    out.push({ km, level, key, reps: 1, unit, label: st.pace ? mmss(st.pace) : level === 0 ? "facile" : level === 1 ? "medio" : "forte" });
  }
  return out.filter((b) => b.km > 0.05).map((b) => ({ km: b.km, level: b.level, label: b.key.startsWith("w") && b.reps > 1 ? `${b.reps} × ${b.unit}` : b.label }));
}

/** Accorcia la seduta a cutKm togliendo dalla fine: i blocchi oltre il limite diventano un solo blocco "tolto". */
export function applyCut(bs: Block[], cutKm: number | null): Block[] {
  const tot = bs.reduce((a, b) => a + b.km, 0);
  if (!cutKm || cutKm >= tot - 0.05) return bs;
  const out: Block[] = []; let acc = 0;
  for (const b of bs) {
    if (acc >= cutKm) break;
    const keep = Math.min(b.km, cutKm - acc);
    out.push({ ...b, km: keep }); acc += keep;
  }
  out.push({ km: tot - cutKm, label: "tolti", level: 0, cut: true });
  return out;
}
