/**
 * Anello dei segnali di recupero: uno spicchio per segnale (variabilità, battito, sonno, come ti senti).
 * Verde: nella norma; giallo: da tenere d'occhio; spento: dato mancante. Nessun punteggio inventato: al centro il conteggio.
 */
export function SignalRing({ signals, size = 116 }: { signals: { key: string; label: string; state: "ok" | "warn" | "na" }[]; size?: number }) {
  const n = signals.length, r = 46, c = 60, gap = 9;
  const known = signals.filter((s) => s.state !== "na").length, ok = signals.filter((s) => s.state === "ok").length;
  const pt = (deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`; };
  const label = known ? `${ok} segnali su ${known} nella norma. ${signals.map((s) => `${s.label}: ${s.state === "ok" ? "nella norma" : s.state === "warn" ? "da tenere d'occhio" : "dato mancante"}`).join("; ")}.` : "Nessun segnale di recupero disponibile oggi.";
  return (
    <svg className="ring" width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label}>
      {signals.map((s, i) => {
        const a0 = (360 / n) * i + gap / 2, a1 = (360 / n) * (i + 1) - gap / 2;
        const d = `M${pt(a0)}A${r} ${r} 0 0 1 ${pt(a1)}`;
        return s.state === "warn"
          ? <g key={s.key}><path className="seg warn-b" d={d} fill="none" strokeWidth="12" strokeLinecap="round" /><path className="seg warn" d={d} fill="none" strokeWidth="8" strokeLinecap="round" /></g>
          : <path key={s.key} className={`seg ${s.state}`} d={d} fill="none" strokeWidth="11" strokeLinecap="round" />;
      })}
      <text x="60" y="63" textAnchor="middle" className="rn">{known ? `${ok}/${known}` : "–"}</text>
      <text x="60" y="80" textAnchor="middle" className="rl">{known ? "segnali ok" : "nessun dato"}</text>
    </svg>
  );
}
