/**
 * Marchio Altura, "la cima è una A": un solo triangolo tagliato in tre fasce. In alto la vetta, al centro la linea gialla
 * dell'orizzonte che fa da traverso, sotto la base con l'intaglio della A. Due soli colori; bordi esterni sulle due falde.
 * Sotto i 44 px usa una variante con i vuoti più larghi. tone "ink": blu notte per i fondi chiari; "aqua": chiaro per i fondi scuri.
 */
const BIG = ["M50.00 15.62 L63.42 41.70 L36.58 41.70Z", "M32.20 50.20 L67.80 50.20 L72.17 58.70 L27.83 58.70Z", "M23.45 67.20 L46.81 67.20 L42.16 79.80 L16.97 79.80Z", "M53.19 67.20 L76.55 67.20 L83.03 79.80 L57.84 79.80Z"], SMALL = ["M50.00 15.62 L62.19 39.30 L37.81 39.30Z", "M32.72 49.20 L67.28 49.20 L71.45 57.30 L28.55 57.30Z", "M23.45 67.20 L46.81 67.20 L42.16 79.80 L16.97 79.80Z", "M53.19 67.20 L76.55 67.20 L83.03 79.80 L57.84 79.80Z"];

export function Mark({ size = 28, tone = "ink", animate = false }: { size?: number; tone?: "ink" | "aqua"; lanes?: string; animate?: boolean }) {
  const fg = tone === "ink" ? "#14273D" : "#FCFDFA", [cap, bar, l, r] = size <= 44 ? SMALL : BIG, sole = tone === "ink" && size <= 44 ? "#EBC330" : "#F2CF4A";
  const p = { strokeWidth: 2.400, strokeLinejoin: "round" as const };
  return (
    <svg className="mk" width={size} height={size} viewBox="10 10 80 80" aria-hidden="true">
      <path className={animate ? "body" : undefined} d={cap} fill={fg} stroke={fg} {...p} />
      <path className={animate ? "dot" : undefined} d={bar} fill={sole} stroke={sole} {...p} />
      <path className={animate ? "body" : undefined} d={l} fill={fg} stroke={fg} {...p} />
      <path className={animate ? "body" : undefined} d={r} fill={fg} stroke={fg} {...p} />
    </svg>
  );
}

/** Logotipo: Altura in Bricolage, minuscolo con iniziale maiuscola. */
export function Wordmark({ height = 32, color = "currentColor" }: { height?: number; color?: string }) {
  return <span className="wm" style={{ fontSize: Math.round(height * 1.05), color }}>Altura</span>;
}
