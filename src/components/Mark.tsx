/**
 * Marchio Altura: una cima che è anche una A, tagliata da una linea gialla che sale da sinistra a destra ed esce oltre la falda.
 * È la salita, il progresso, il tuo limite ("Know your edge"). Due soli colori: blu notte (o chiaro sui fondi scuri) e giallo.
 * tone "ink": per i fondi chiari; tone "aqua": per i fondi scuri.
 */
const UP = "M43.19 13.00 L44.81 13.00 L55.12 34.43 L27.84 44.90Z", BAND = "M23.67 53.57 L74.99 33.87 L80.86 46.08 L15.14 71.31Z", BASE = "M11.04 79.49 L66.44 57.61 L80.80 87.20 L56.60 87.20 L44.00 70.20 L31.40 87.20 L7.20 87.20Z";

export function Mark({ size = 28, tone = "ink", animate = false }: { size?: number; tone?: "ink" | "aqua"; lanes?: string; animate?: boolean }) {
  const fg = tone === "ink" ? "#14273D" : "#FCFDFA", sole = tone === "ink" && size <= 44 ? "#EBC330" : "#F2CF4A", p = { strokeWidth: 2, strokeLinejoin: "round" as const };
  return (
    <svg className="mk" width={size} height={size} viewBox="4 5 90 90" aria-hidden="true">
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
