/** La settimana giorno per giorno: chilometri di corsa fatti, altre attività, e quello che resta in programma. */
export function Sette({ days, today }: { days: { d: string; letter: string; run: number; other: number; plan: number }[]; today: string }) {
  const max = Math.max(1, ...days.map((x) => Math.max(x.run + x.other, x.plan)));
  const H = 104, h = (v: number) => (v <= 0 ? 0 : Math.max(4, Math.round((v / max) * H)));
  const km = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1).replace(".", ","));
  return (
    <div className="sette" role="img" aria-label={days.map((x) => `${x.letter}: ${x.run + x.other > 0 ? `${km(x.run + x.other)} km fatti` : x.plan > 0 ? `${km(x.plan)} km in programma` : "riposo"}`).join(", ")}>
      {days.map((x) => {
        const done = x.run + x.other, show = done > 0 ? done : x.plan;
        return (
          <div key={x.d} className={x.d === today ? "se-g oggi" : "se-g"} aria-hidden="true">
            <p className="se-v num">{show > 0 ? km(show) : ""}</p>
            <div className="se-b" style={{ height: H }}>
              {done > 0 ? <>{x.other > 0 && <i className="altro" style={{ height: h(x.other) }} />}{x.run > 0 && <i className="corsa" style={{ height: h(x.run) }} />}</>
                : x.plan > 0 ? <i className="piano" style={{ height: h(x.plan) }} /> : <i className="vuoto" />}
            </div>
            <p className="se-l">{x.letter}</p>
          </div>
        );
      })}
    </div>
  );
}
