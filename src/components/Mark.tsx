/**
 * Marchio Altura: una cima che è anche una A, tagliata da una linea gialla che sale da sinistra a destra ed esce oltre la falda.
 * È la salita, il progresso, il tuo limite ("Know your edge"). Due soli colori: blu notte (o chiaro sui fondi scuri) e giallo.
 * tone "ink": per i fondi chiari; tone "aqua": per i fondi scuri.
 */
const UP = "M45.00 12.74 L53.48 30.14 L32.62 38.15Z", BAND = "M27.55 48.56 L70.99 31.88 L70.99 42.17 L21.39 61.20Z", BASE = "M15.77 71.65 L64.77 52.22 L81.80 87.20 L57.60 87.20 L45.00 69.20 L32.40 87.20 L8.20 87.20Z";

export function Mark({ size = 28, tone = "ink", animate = false }: { size?: number; tone?: "ink" | "aqua"; lanes?: string; animate?: boolean }) {
  const fg = tone === "ink" ? "#14273D" : "#FCFDFA", sole = tone === "ink" && size <= 44 ? "#EBC330" : "#F2CF4A", p = { strokeWidth: 2.400, strokeLinejoin: "round" as const };
  return (
    <svg className="mk" width={size} height={size} viewBox="6 6 88 88" aria-hidden="true">
      <path className={animate ? "body" : undefined} d={UP} fill={fg} stroke={fg} {...p} />
      <path className={animate ? "body" : undefined} d={BASE} fill={fg} stroke={fg} strokeWidth={1.600} strokeLinejoin="round" />
      <path className={animate ? "dot" : undefined} d={BAND} fill={sole} stroke={sole} {...p} />
    </svg>
  );
}

/** Logotipo: Altura in Bricolage, minuscolo con iniziale maiuscola. */
export function Wordmark({ height = 32, color = "currentColor" }: { height?: number; color?: string }) {
  return <span className="wm" style={{ fontSize: Math.round(height * 1.05), color }}>Altura</span>;
}
