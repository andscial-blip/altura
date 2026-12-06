/**
 * Marchio Altura, "la cima è una A": la vetta innevata sta sopra la linea gialla dell'orizzonte, che fa da traverso alla A.
 * tone "ink": blu notte per i fondi chiari; tone "aqua": chiaro per i fondi scuri.
 */
export function Mark({ size = 28, tone = "ink", animate = false }: { size?: number; tone?: "ink" | "aqua"; lanes?: string; animate?: boolean }) {
  const fg = tone === "ink" ? "#14273D" : "#FCFDFA", sec = tone === "ink" ? "#5DB3A1" : "#8CCFC0";
  return (
    <svg className="mk" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {size <= 44 ? (<>
        <path d="M50 12 L66 40 H34Z" fill={sec} stroke={sec} strokeWidth="7" strokeLinejoin="round" />
        <rect x="9" y="50" width="82" height="13" rx="6.500" fill="#F2CF4A" />
        <path d="M26 74 H44 L35 88 H17Z" fill={fg} stroke={fg} strokeWidth="7" strokeLinejoin="round" />
        <path d="M74 74 H56 L65 88 H83Z" fill={fg} stroke={fg} strokeWidth="7" strokeLinejoin="round" />
      </>) : (<>
      <path className={animate ? "body" : undefined} d="M50 15 L64.500 42.500 H35.500Z" fill={sec} stroke={sec} strokeWidth="6" strokeLinejoin="round" />
      <rect className={animate ? "dot" : undefined} x="3" y="50" width="94" height="9" rx="4.500" fill="#F2CF4A" />
      <path className={animate ? "body" : undefined} d="M25 67.500 H46.500 L35.500 85 H15.500Z" fill={fg} stroke={fg} strokeWidth="6" strokeLinejoin="round" />
      <path className={animate ? "body" : undefined} d="M75 67.500 H53.500 L64.500 85 H84.500Z" fill={fg} stroke={fg} strokeWidth="6" strokeLinejoin="round" />
      </>)}
    </svg>
  );
}

/** Logotipo: Altura in Bricolage, minuscolo con iniziale maiuscola. */
export function Wordmark({ height = 32, color = "currentColor" }: { height?: number; color?: string }) {
  return <span className="wm" style={{ fontSize: Math.round(height * 1.05), color }}>Altura</span>;
}
