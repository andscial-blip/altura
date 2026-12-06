import type { Block } from "@/lib/workout";

/**
 * La seduta a gradoni: larghezza = chilometri, altezza = intensità. Il ritmo è scritto dentro il blocco quando c'è spazio,
 * sopra quando non c'è; la parte tolta è tratteggiata e una bandierina segna dove fermarsi.
 */
export function Gradoni({ blocks }: { blocks: Block[] }) {
  const W = 326, B = 118, gap = 4, H = [46, 60, 76, 96];
  const tot = blocks.reduce((a, b) => a + b.km, 0) || 1;
  const usable = W - gap * (blocks.length - 1);
  // larghezza minima per restare leggibili, poi si riscalano le altre
  const raw = blocks.map((b) => Math.max(30, (usable * b.km) / tot));
  const k = usable / raw.reduce((a, b) => a + b, 0);
  const ws = raw.map((w) => w * k);
  const kmTxt = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1).replace(".", ","));
  const fill = ["#8CCFC0", "#5DB3A1", "#2F8573", "#1F6B5C"];
  let x = 0, flagX: number | null = null;
  const els = blocks.map((b, i) => {
    const w = ws[i], h = b.cut ? H[Math.max(...blocks.filter((o) => !o.cut).map((o) => o.level), 0)] + 20 : H[b.level], x0 = x;
    x += w + gap;
    if (b.cut) {
      flagX = x0 - gap / 2;
      return (
        <g key={i}>
          <rect x={x0 + 8.750} y={B - h + 0.750} width={Math.max(8, w - 9.500)} height={h - 1.500} rx="8" fill="none" stroke="var(--inchiostro)" strokeWidth="1.5" strokeDasharray="1.5 5" strokeLinecap="round" />
          {w >= 52 && <text className="et f" x={x0 + 4 + w / 2} y={B - h / 2 + 4} textAnchor="middle">tolti</text>}
          <text className="et f" x={x0 + 4 + w / 2} y={B + 20} textAnchor="middle">{kmTxt(b.km)} km</text>
        </g>
      );
    }
    const inside = w >= 58, dark = b.level >= 2;
    return (
      <g key={i}>
        <rect x={x0} y={B - h} width={w} height={h} rx="8" fill={fill[b.level]} />
        <text className="et n" x={inside ? (w >= 120 ? x0 + 14 : x0 + w / 2) : x0 + w / 2} y={inside ? B - h / 2 + 5 : B - h - 8} textAnchor={inside && w >= 120 ? "start" : "middle"} style={inside ? { fill: dark ? "#FCFDFA" : "#14273D" } : undefined}>{b.label}</text>
        {w >= 34 && <text className="et f" x={x0 + w / 2} y={B + 20} textAnchor="middle">{kmTxt(b.km)} km</text>}
      </g>
    );
  });
  // l'area si adatta al gradone più alto: niente vuoto sopra una seduta tutta facile
  const top = Math.max(...blocks.map((b, i) => (b.cut ? 0 : H[b.level] + (ws[i] >= 58 ? 0 : 20))), 0);
  const y0 = Math.max(0, B - Math.max(top, flagX !== null ? top + 44 : 0) - 8);
  return (
    <svg className="gradoni" viewBox={`0 ${y0} ${W} ${150 - y0}`} role="img" aria-label={`Seduta in ${blocks.length} tratti: ${blocks.map((b) => `${kmTxt(b.km)} km ${b.cut ? "tolti" : b.label}`).join(", ")}`}>
      {els}
      {flagX !== null && <><line x1={flagX} x2={flagX} y1={y0 + 6} y2={B} stroke="var(--inchiostro)" strokeWidth="2" strokeLinecap="round" /><path d={`M${flagX} ${y0 + 6}h22l-5.500 7 5.500 7h-22z`} fill="#F2CF4A" stroke="var(--inchiostro)" strokeWidth="1.5" strokeLinejoin="round" /></>}
    </svg>
  );
}
