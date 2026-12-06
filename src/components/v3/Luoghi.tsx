/**
 * Efficienza per luogo: una striscia per ogni luogo, tutte sullo stesso asse dei mesi ma ognuna con la sua scala
 * (caldo, quota e tapis roulant spostano il valore: conta l'andamento di ciascuna, non il confronto tra loro).
 * A destra di ogni striscia la variazione dal primo all'ultimo mese con dati.
 */
export function Luoghi({ months, rows, labels }: { months: string[]; rows: { label: string; pts: { m: string; v: number | null }[]; pct: number | null }[]; labels: { first: string; last: string } }) {
  const W = 326, SH = 40, GAP = 42, n = months.length, cx = (i: number) => 8 + ((W - 16) * i) / Math.max(1, n - 1), H = 24 + rows.length * (SH + GAP) - GAP + 26;
  return (
    <svg className="gradoni" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Metri per battito per luogo: ${rows.map((r) => `${r.label} ${r.pct === null ? "pochi dati" : `${r.pct >= 0 ? "più" : "meno"} ${Math.abs(r.pct).toFixed(1).replace(".", ",")}%`}`).join("; ")}`}>
      {rows.map((r, k) => {
        const top = 24 + k * (SH + GAP), vals = r.pts.map((p) => p.v).filter((v): v is number => v !== null);
        const lo = Math.min(...vals), hi = Math.max(...vals), sp = Math.max(hi - lo, hi * 0.02, 0.01), y = (v: number) => top + SH - ((v - (lo - sp * 0.2)) / (sp * 1.4)) * SH;
        const idx = r.pts.map((p, i) => (p.v === null ? -1 : i)).filter((i) => i >= 0), first = idx[0], last = idx[idx.length - 1];
        const d = idx.map((i, j) => `${j ? "L" : "M"}${cx(i).toFixed(1)} ${y(r.pts[i].v!).toFixed(1)}`).join("");
        const up = r.pct !== null && r.pct > 2, down = r.pct !== null && r.pct < -2;
        return (
          <g key={r.label}>
            <text className="et f" x="0" y={top - 10}>{r.label}</text>
            <text className="et f" x={W} y={top - 10} textAnchor="end">{r.pct === null ? "pochi dati" : `${r.pct >= 0 ? "+" : "−"}${Math.abs(r.pct).toFixed(1).replace(".", ",")}%`}</text>
            <line x1="0" x2={W} y1={top + SH} y2={top + SH} stroke="var(--inchiostro)" strokeOpacity=".14" />
            {idx.length > 1 && <path d={`${d}L${cx(last).toFixed(1)} ${top + SH}L${cx(first).toFixed(1)} ${top + SH}Z`} fill="#5DB3A1" fillOpacity=".2" />}
            {idx.length > 1 && <path d={d} fill="none" stroke={down ? "var(--inchiostro)" : "var(--abete)"} strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />}
            {idx.length > 0 && <circle cx={cx(first)} cy={y(r.pts[first].v!)} r="3" fill="var(--inchiostro)" />}
            {idx.length > 0 && <circle cx={cx(last)} cy={y(r.pts[last].v!)} r="4.500" fill={up ? "var(--sole)" : "var(--foglio)"} stroke="var(--inchiostro)" strokeWidth="2.200" />}
          </g>
        );
      })}
      <text className="et" x="0" y={H - 4}>{labels.first}</text><text className="et" x={W} y={H - 4} textAnchor="end">{labels.last}</text>
    </svg>
  );
}
