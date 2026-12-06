/**
 * Marchio Altura: una A che è anche una vetta, con il traverso giallo ("il tuo limite, oggi").
 * tone "ink": tratto blu notte per i fondi chiari; tone "aqua": tratto chiaro per i fondi scuri.
 */
export function Mark({ size = 28, tone = "ink", animate = false }: { size?: number; tone?: "ink" | "aqua"; lanes?: string; animate?: boolean }) {
  return (
    <svg className="mk" width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <path className={animate ? "lane" : undefined} d="M5 25 L15 6 L25 25" fill="none" stroke={tone === "ink" ? "#14273D" : "#FCFDFA"} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path className={animate ? "dot" : undefined} d="M10.500 17.500h9" stroke="#F2CF4A" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

/** Logotipo: Altura in Bricolage, minuscolo con iniziale maiuscola. */
export function Wordmark({ height = 32, color = "currentColor" }: { height?: number; color?: string }) {
  return <span className="wm" style={{ fontSize: Math.round(height * 1.05), color }}>Altura</span>;
}
