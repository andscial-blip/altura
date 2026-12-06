const mmss = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

/** I parziali al chilometro come barre: più alta = più veloce; la più scura è il chilometro migliore. */
export function Parziali({ splits, label }: { splits: { km: number; pace_s: number; dist_m: number }[]; label: string }) {
  const W = 326, B = 122, gap = splits.length > 24 ? 2 : 3;
  const min = Math.min(...splits.map((s) => s.pace_s)), max = Math.max(...splits.map((s) => s.pace_s));
  const whole = splits.filter((s) => s.dist_m >= 990), best = whole.length > 1 && max - min >= 3 ? whole.reduce((b, s) => (s.pace_s < b.pace_s ? s : b)) : null;
  const tot = splits.reduce((a, s) => a + Math.min(1, s.dist_m / 1000), 0), unit = (W - gap * (splits.length - 1)) / tot;
  const labels = splits.length <= 9 && max - min >= 3;   // con pochi chilometri il ritmo sta scritto sopra ogni barra
  let x = 0;
  return (
    <svg className="gradoni" viewBox={`0 0 ${W} ${B + 24}`} role="img" aria-label={label}>
      {splits.map((s, i) => {
        const w = Math.max(2, unit * Math.min(1, s.dist_m / 1000)), h = max - min >= 3 ? 34 + (66 * (max - s.pace_s)) / (max - min) : 70, x0 = x;
        x += w + gap;
        const tick = s.dist_m >= 990 && (s.km === 1 || s.km % 5 === 0);
        return <g key={i}><rect x={x0} y={B - h} width={w} height={h} rx={Math.min(5, w / 2)} fill={s === best ? "var(--abete)" : "#5DB3A1"} fillOpacity={s === best ? 1 : 0.75} />{tick && <text className="et" x={x0 + w / 2} y={B + 18} textAnchor="middle">{s.km}</text>}{labels && s.dist_m >= 990 && <text className="et f" x={x0 + w / 2} y={B - h - 6} textAnchor="middle">{mmss(s.pace_s)}</text>}</g>;
      })}
    </svg>
  );
}
