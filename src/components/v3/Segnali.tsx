/**
 * Tre segnali, quattordici giorni, un solo asse del tempo: sonno (barre, tratteggio alle 7 ore), variabilità (linea dentro la tua fascia),
 * battito a riposo (linea contro la tua media). Il protagonista della pagina Recupero.
 */
type N = number | null;
const hm = (h: number) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;

export function Segnali({ days, sleep, hrv, band, rhr, rhrAvg, labels }: { days: string[]; sleep: N[]; hrv: N[]; band: { lo: number; hi: number } | null; rhr: N[]; rhrAvg: number | null; labels: { first: string; last: string } }) {
  const W = 326, n = days.length, step = W / n, bw = Math.min(14, step - 5), cx = (i: number) => step * i + step / 2, SH = 46;
  const last = <T,>(a: (T | null)[]) => { for (let i = a.length - 1; i >= 0; i--) if (a[i] !== null) return { i, v: a[i] as T }; return null; };
  const path = (a: N[], y: (v: number) => number) => { let d = "", pen = false; a.forEach((v, i) => { if (v === null) { pen = false; return; } d += `${pen ? "L" : "M"}${cx(i).toFixed(1)} ${y(v).toFixed(1)}`; pen = true; }); return d; };
  const scale = (vals: number[], top: number, pad = 0.15) => { const lo = Math.min(...vals), hi = Math.max(...vals), sp = Math.max(hi - lo, 1), a = lo - sp * pad, b = hi + sp * pad; return (v: number) => top + SH - ((v - a) / (b - a)) * SH; };

  // sonno
  const T1 = 26, sMax = Math.max(9, ...sleep.filter((v): v is number => v !== null)), ys = (h: number) => T1 + SH - (h / sMax) * SH, ls = last(sleep);
  // variabilità
  const T2 = T1 + SH + 44, hv = hrv.filter((v): v is number => v !== null), yh = hv.length ? scale([...hv, ...(band ? [band.lo, band.hi] : [])], T2) : null, lh = last(hrv);
  // battito
  const T3 = T2 + SH + 44, rv = rhr.filter((v): v is number => v !== null), yr = rv.length ? scale([...rv, ...(rhrAvg ? [rhrAvg] : [])], T3, 0.3) : null, lr = last(rhr);
  const H = T3 + SH + 26;
  const Ring = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="4.500" fill="var(--foglio)" stroke="var(--inchiostro)" strokeWidth="2.200" />;
  const Head = ({ y, t, v }: { y: number; t: string; v: string | null }) => <><text className="et f" x="0" y={y - 10}>{t}</text>{v && <text className="et f" x={W} y={y - 10} textAnchor="end">{v}</text>}</>;
  return (
    <svg className="gradoni" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Ultimi ${n} giorni: sonno ${ls ? hm(ls.v) : "senza dati"}, variabilità ${lh ? Math.round(lh.v) + " ms" : "senza dati"}, battito a riposo ${lr ? Math.round(lr.v) + " bpm" : "senza dati"}`}>
      <Head y={T1} t="Sonno" v={ls ? hm(ls.v) : null} />
      {sleep.map((v, i) => v === null ? <rect key={i} x={cx(i) - bw / 2} y={T1 + SH - 3} width={bw} height="3" rx="1.500" fill="var(--filo)" /> : <rect key={i} x={cx(i) - bw / 2} y={ys(v)} width={bw} height={Math.max(3, T1 + SH - ys(v))} rx={Math.min(5, bw / 2)} fill={v < 6 ? "var(--inchiostro)" : "#5DB3A1"} fillOpacity={v < 6 ? 1 : 0.8} />)}
      <line x1="0" x2={W} y1={ys(7)} y2={ys(7)} stroke="var(--inchiostro)" strokeWidth="1.500" strokeDasharray="1.5 5" strokeLinecap="round" />

      <Head y={T2} t="Variabilità notturna" v={lh ? `${Math.round(lh.v)} ms` : null} />
      {yh && band && <rect x="0" width={W} y={yh(band.hi)} height={Math.max(2, yh(band.lo) - yh(band.hi))} rx="6" fill="#5DB3A1" fillOpacity=".22" />}
      {yh && <path d={path(hrv, yh)} fill="none" stroke="var(--abete)" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />}
      {yh && lh && <Ring x={cx(lh.i)} y={yh(lh.v)} />}

      <Head y={T3} t="Battito a riposo" v={lr ? `${Math.round(lr.v)} bpm` : null} />
      {yr && rhrAvg && <line x1="0" x2={W} y1={yr(rhrAvg)} y2={yr(rhrAvg)} stroke="var(--inchiostro)" strokeWidth="1.500" strokeDasharray="1.5 5" strokeLinecap="round" />}
      {yr && <path d={path(rhr, yr)} fill="none" stroke="var(--inchiostro)" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />}
      {yr && lr && <Ring x={cx(lr.i)} y={yr(lr.v)} />}

      <text className="et" x="0" y={H - 4}>{labels.first}</text><text className="et" x={W} y={H - 4} textAnchor="end">{labels.last}</text>
    </svg>
  );
}
