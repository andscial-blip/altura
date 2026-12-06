/**
 * Marchio Altura 2.0, identità "Sentiero": un tracciato che sale verso la vetta gialla.
 * tone "ink": riquadro blu notte con sentiero verde (fondi chiari); tone "aqua": solo sentiero e vetta, per i fondi scuri.
 */
export function Mark({ size = 28, tone = "ink", animate = false }: { size?: number; tone?: "ink" | "aqua"; lanes?: string; animate?: boolean }) {
  return (
    <svg className="mk" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {tone === "ink" && <rect className={animate ? "body" : undefined} x="6" y="6" width="88" height="88" rx="24" fill="#17324D" />}
      <path className={animate ? "lane" : undefined} d="M22 70C36 70 36 42 50 42C62 42 62 56 77 31" fill="none" stroke="#A8D48F" strokeWidth="9" strokeLinecap="round" />
      <circle className={animate ? "dot" : undefined} cx="77" cy="30" r="8.5" fill="#F1D36B" />
    </svg>
  );
}

/** Logotipo: ALTURA in Barlow Condensed maiuscolo. */
export function Wordmark({ height = 32, color = "currentColor" }: { height?: number; color?: string }) {
  return <span className="wm" style={{ fontSize: Math.round(height * 1.15), color }}>Altura</span>;
}
