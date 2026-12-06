/** Settimana a colpo d'occhio: una colonna per giorno, km fatti (piena) e km in programma (tratteggiata). Solo HTML e CSS. */
export function WeekBars({ days }: { days: { key: string; letter: string; done: number; plan: number; today?: boolean }[] }) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.done, d.plan)));
  const n1 = (v: number) => (v >= 10 ? Math.round(v).toString() : v.toLocaleString("it-IT", { maximumFractionDigits: 1 }));
  return (
    <div className="wkb" role="img" aria-label={`Chilometri per giorno: ${days.map((d) => `${d.letter} ${d.done > 0 ? n1(d.done) + " fatti" : d.plan > 0 ? n1(d.plan) + " in programma" : "riposo"}`).join(", ")}`}>
      {days.map((d) => {
        const v = d.done > 0 ? d.done : d.plan;
        return (
          <div key={d.key} className={`c${d.today ? " t" : ""}`} aria-hidden="true">
            <span className="n">{v > 0 ? n1(v) : ""}</span>
            <span className="b"><i className={d.done > 0 ? "d" : d.plan > 0 ? "p" : "z"} style={{ height: v > 0 ? `${Math.max(8, (v / max) * 100)}%` : undefined }} /></span>
            <span className="l">{d.letter}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Il sentiero verso la gara: il tracciato del marchio come avanzamento del piano, con la vetta gialla il giorno della gara. */
export function GoalTrail({ p, left, mid, right }: { p: number; left: string; mid: string; right: string }) {
  const t = Math.max(0.02, Math.min(0.98, p));
  const P = [[8, 58], [120, 58], [190, 16], [312, 12]] as const;
  const lerp = (a: readonly number[], b: readonly number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const a = lerp(P[0], P[1], t), b = lerp(P[1], P[2], t), c = lerp(P[2], P[3], t), d = lerp(a, b, t), e = lerp(b, c, t), f = lerp(d, e, t);
  const r = (x: number[]) => `${x[0].toFixed(1)} ${x[1].toFixed(1)}`;
  return (
    <div className="trail">
      <svg viewBox="0 0 320 70" role="img" aria-label={`${mid}. ${right}`}>
        <path d={`M${P[0].join(" ")}C${P[1].join(" ")} ${P[2].join(" ")} ${P[3].join(" ")}`} className="tr-all" />
        <path d={`M${P[0].join(" ")}C${r(a)} ${r(d)} ${r(f)}`} className="tr-done" />
        <circle cx={f[0]} cy={f[1]} r="6" className="tr-now" />
        <circle cx={P[3][0]} cy={P[3][1]} r="5.5" className="tr-top" />
      </svg>
      <div className="tr-l" aria-hidden="true"><span>{left}</span><span>{mid}</span><span>{right}</span></div>
    </div>
  );
}
