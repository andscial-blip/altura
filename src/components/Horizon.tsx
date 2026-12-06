/**
 * Illustrazione di Altura: orizzonte con due file di colline, il sentiero che sale alla vetta e il cielo che segue il giudizio
 * (sole alto = via libera, sole basso con una nuvola = prudenza, luna = recupero). Decorativa, piatta, senza testo.
 */
export function Horizon({ level }: { level: string }) {
  return (
    <svg className="horizon" viewBox="0 0 360 72" aria-hidden="true">
      {level === "rosso" ? (
        <><path className="hz-moon" d="M286 14a13 13 0 1 0 12 19a10.5 10.5 0 0 1-12-19z" /><circle className="hz-star" cx="238" cy="14" r="1.6" /><circle className="hz-star" cx="318" cy="30" r="1.3" /><circle className="hz-star" cx="262" cy="34" r="1.2" /></>
      ) : level === "giallo" ? (
        <><circle className="hz-sun" cx="290" cy="38" r="13" /><path className="hz-cloud" d="M228 30a8 8 0 0 1 15.5-2.5a6.500 6.500 0 0 1 9.500 5.500a5.500 5.500 0 0 1-1 11h-23a7 7 0 0 1-1-14z" /></>
      ) : level === "verde" ? (
        <circle className="hz-sun" cx="290" cy="20" r="13" />
      ) : <circle className="hz-sun off" cx="290" cy="26" r="13" />}
      <path className="hz-far" d="M0 72V50C40 34 70 44 104 38S168 16 206 30S276 52 312 40S346 34 360 38V72z" />
      <path className="hz-near" d="M0 72V60C36 50 60 58 96 54S150 40 190 48S262 64 300 56S340 50 360 54V72z" />
      <path className="hz-trail" d="M18 66C70 66 96 50 140 49S190 44 206 31" />
      <circle className="hz-top" cx="206" cy="30" r="3.6" />
    </svg>
  );
}
