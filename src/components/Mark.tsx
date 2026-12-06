/**
 * Marchio Altura, "la cima è una A": un solo triangolo tagliato in tre fasce. In alto la vetta innevata, al centro la linea
 * gialla dell'orizzonte che fa da traverso, sotto i due piedi della A. Tutti i bordi esterni stanno sulle due falde del triangolo.
 * tone "ink": blu notte per i fondi chiari; tone "aqua": chiaro per i fondi scuri.
 */
const CAP = "M50.00 17.37 L61.65 40.00 L38.35 40.00Z", BAR = "M33.21 50.00 L66.79 50.00 L69.88 56.00 L30.12 56.00Z", LEG_L = "M24.97 66.00 L37.47 66.00 L30.78 79.00 L18.28 79.00Z", LEG_R = "M62.53 66.00 L75.03 66.00 L81.72 79.00 L69.22 79.00Z";

export function Mark({ size = 28, tone = "ink", animate = false }: { size?: number; tone?: "ink" | "aqua"; lanes?: string; animate?: boolean }) {
  const fg = tone === "ink" ? "#14273D" : "#FCFDFA", sec = tone === "ink" ? "#5DB3A1" : "#8CCFC0", p = { strokeWidth: 4, strokeLinejoin: "round" as const };
  return (
    <svg className="mk" width={size} height={size} viewBox="8 8 84 84" aria-hidden="true">
      <path className={animate ? "body" : undefined} d={CAP} fill={sec} stroke={sec} {...p} />
      <path className={animate ? "dot" : undefined} d={BAR} fill="#F2CF4A" stroke="#F2CF4A" {...p} />
      <path className={animate ? "body" : undefined} d={LEG_L} fill={fg} stroke={fg} {...p} />
      <path className={animate ? "body" : undefined} d={LEG_R} fill={fg} stroke={fg} {...p} />
    </svg>
  );
}

/** Logotipo: Altura in Bricolage, minuscolo con iniziale maiuscola. */
export function Wordmark({ height = 32, color = "currentColor" }: { height?: number; color?: string }) {
  return <span className="wm" style={{ fontSize: Math.round(height * 1.05), color }}>Altura</span>;
}
