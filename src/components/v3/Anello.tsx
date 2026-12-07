/** Anello: una quota da 0 a 1 disegnata come arco, con il numero al centro. Senza dato resta la sola traccia. */
export function Anello({ frac, big, unit, label, sub, alert, tone }: { frac: number | null; big: string; unit?: string; label: string; sub?: string | null; alert?: boolean; tone?: "cielo" | "prato" }) {
  const R = 46, C = 2 * Math.PI * R, f = frac === null ? 0 : Math.max(0, Math.min(1, frac));
  return (
    <div className={`anello${alert ? " att" : ""}${tone ? ` t-${tone}` : ""}`} role="img" aria-label={`${label}: ${big}${unit ? " " + unit : ""}${sub ? ", " + sub : ""}`}>
      <div className="an-d">
        <svg viewBox="0 0 108 108" aria-hidden="true">
          <circle className="an-t" cx="54" cy="54" r={R} />
          {f > 0 && <circle className="an-v" cx="54" cy="54" r={R} strokeDasharray={`${f * C} ${C}`} transform="rotate(-90 54 54)" />}
        </svg>
        <p className="an-n num">{big}{unit && <span>{unit}</span>}</p>
      </div>
      <p className="an-l">{label}</p>
      {sub && <p className="an-s">{sub}</p>}
    </div>
  );
}
