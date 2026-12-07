import Link from "next/link";

/** Andamento in miniatura: linea degli ultimi giorni, media tratteggiata, ultimo punto in evidenza. I giorni senza dato spezzano la linea. */
export function Scintilla({ values, avg, bars }: { values: (number | null)[]; avg?: number | null; bars?: boolean }) {
  const W = 120, H = 34, P = 4;
  const v = values.filter((x): x is number => x !== null);
  if (v.length < 2) return <svg className="scintilla" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" />;
  const all = avg != null ? [...v, avg] : v;
  const lo = bars ? 0 : Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
  const X = (i: number) => P + (i * (W - 2 * P)) / (values.length - 1), Y = (x: number) => H - P - ((x - lo) / span) * (H - 2 * P);
  let d = "", pen = false, li = -1;
  values.forEach((x, i) => { if (x === null) { pen = false; return; } d += `${pen ? "L" : "M"}${X(i).toFixed(1)} ${Y(x).toFixed(1)}`; pen = true; li = i; });
  const bw = (W - 2 * P) / values.length - 2;
  return (
    <svg className="scintilla" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {avg != null && <line className="sc-m" x1={P} x2={W - P} y1={Y(avg)} y2={Y(avg)} />}
      {bars ? values.map((x, i) => x === null ? null : <rect key={i} className={i === li ? "sc-b on" : "sc-b"} x={P + i * ((W - 2 * P) / values.length) + 1} y={Y(x)} width={bw} height={Math.max(1.5, H - P - Y(x))} rx="1.5" />)
        : <><path className="sc-l" d={d} />{li >= 0 && <circle className="sc-p" cx={X(li)} cy={Y(values[li]!)} r="3" />}</>}
    </svg>
  );
}

/** Tessera di una misura: nome, valore grande, confronto con la propria media, andamento. */
export function Dato({ href, label, value, unit, note, values, avg, bars, alert, larga, tone }: { href?: string; label: string; value: string; unit?: string; note?: string | null; values?: (number | null)[]; avg?: number | null; bars?: boolean; alert?: boolean; larga?: boolean; tone?: "cielo" | "prato" }) {
  const body = (
    <>
      <p className="da-l">{label}</p>
      <p className="da-v num">{value}{unit && <span>{unit}</span>}</p>
      <p className="da-n">{note ?? " "}</p>
      {values && <Scintilla values={values} avg={avg} bars={bars} />}
    </>
  );
  const cls = `dato${alert ? " att" : ""}${larga ? " larga" : ""}${tone ? ` t-${tone}` : ""}`;
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
