/**
 * La stima del tempo di gara nel tempo: la linea è la storia, il ventaglio da oggi alla gara è il margine della stima
 * (non una previsione di miglioramento), la linea a puntini l'obiettivo. In alto si va più veloci.
 */
const hmm = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
const hms = (s: number) => { const r = Math.round(s / 10) * 10; return `${Math.floor(r / 3600)}:${String(Math.floor((r % 3600) / 60)).padStart(2, "0")}:${String(r % 60).padStart(2, "0")}`; };
const exact = (s: number) => { const r = Math.round(s); return `${Math.floor(r / 3600)}:${String(Math.floor((r % 3600) / 60)).padStart(2, "0")}:${String(r % 60).padStart(2, "0")}`; };
const T = (d: string) => Date.parse(d + "T12:00:00Z");

export function Cono({ series, today, race, now, lo, hi, target, fromLabel, raceLabel }: { series: { d: string; v: number }[]; today: string; race: string; now: number; lo: number; hi: number; target: number | null; fromLabel: string; raceLabel: string }) {
  const W = 326, L = 44, R = 316, Tp = 44, B = 172;
  const pts = [...series.filter((p) => p.d < today), { d: today, v: now }];
  const vals = [...pts.map((p) => p.v), lo, hi, ...(target ? [target] : [])];
  const span = Math.max(Math.max(...vals) - Math.min(...vals), 120), min = Math.min(...vals) - span * 0.22, max = Math.max(...vals) + span * 0.22;
  const t1 = T(race), t0 = pts.length > 1 ? Math.min(T(pts[0].d), T(today) - (t1 - T(today)) * 1.3) : T(today) - (t1 - T(today)) * 0.06;
  const X = (d: string) => L + ((R - L) * (T(d) - t0)) / (t1 - t0), Y = (s: number) => Tp + ((B - Tp) * (s - min)) / (max - min);
  const step = [60, 120, 180, 300, 600, 900].find((s) => (max - min) / s <= 4) ?? 1200;
  const ticks: number[] = []; for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(v);
  const xn = X(today), yn = Y(now), wide = xn - L >= 150;
  // etichette dei tempi lungo l'asse: si saltano quelle troppo vicine alla linea dell'obiettivo
  return (
    <svg className="cono" viewBox={`0 0 ${W} 200`} role="img" aria-label={`Stima del tempo di gara: oggi ${hms(now)}, margine tra ${hms(lo)} e ${hms(hi)}${target ? `, obiettivo ${hms(target)}` : ""}`}>
      {ticks.map((v) => <g key={v}><line x1={L} x2={R} y1={Y(v)} y2={Y(v)} stroke="var(--inchiostro)" strokeOpacity=".14" /><text className="et" x="0" y={Y(v) + 4}>{hmm(v)}</text></g>)}
      <defs><linearGradient id="ventaglio" x1="0" x2="1"><stop offset="0" stopColor="#5DB3A1" stopOpacity=".15" /><stop offset="1" stopColor="#5DB3A1" stopOpacity=".7" /></linearGradient></defs>
      <text className="et" x="0" y="14">più veloce in alto</text>
      <path d={`M${xn} ${yn}L${R} ${Y(lo)}L${R} ${Y(hi)}Z`} fill="url(#ventaglio)" />
      <text className="et f" x={R - 8} y={Y(lo) - 7} textAnchor="end">{hms(lo)}</text><text className="et f" x={R - 8} y={Y(hi) + 16} textAnchor="end">{hms(hi)}</text>
      {pts.length > 1 && <path d={pts.map((p, i) => `${i ? "L" : "M"}${X(p.d).toFixed(1)} ${Y(p.v).toFixed(1)}`).join("")} fill="none" stroke="var(--abete)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
      {target && <><line x1={L} x2={R} y1={Y(target)} y2={Y(target)} stroke="var(--inchiostro)" strokeWidth="2" strokeDasharray="1.5 6" strokeLinecap="round" />
        <text className="et f" x={wide ? L + 4 : xn + 14} y={target > now ? Y(target) + 17 : Y(target) - 8} textAnchor="start">Obiettivo {exact(target)}</text></>}
      <line x1={R} x2={R} y1="8" y2={B} stroke="var(--inchiostro)" strokeWidth="2" strokeLinecap="round" />
      <path d={`M${R} 8h-20l5 6.500-5 6.500h20z`} fill="#F2CF4A" stroke="var(--inchiostro)" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={xn} cy={yn} r="6.5" fill="#FCFDFA" stroke="var(--inchiostro)" strokeWidth="2.5" />
      <text className="et" x={L} y={B + 22}>{fromLabel}</text><text className="et" x={R} y={B + 22} textAnchor="end">{raceLabel}</text>
    </svg>
  );
}
