/**
 * Illustrazione di Altura: orizzonte con due file di colline, il sentiero che sale alla vetta e il cielo che segue il giudizio
 * (sole alto = via libera, sole basso con una nuvola = prudenza, luna = recupero). Decorativa, piatta, senza testo.
 */
export function Horizon({ level }: { level: string }) {
  return (
    <svg className="horizon" viewBox="0 0 360 72" aria-hidden="true">
      {level === "rosso" ? (
        <><path className="hz-moon" d="M296 4a10 10 0 1 0 9.200 14.600a8 8 0 0 1-9.200-14.600z" /><circle className="hz-star" cx="238" cy="14" r="1.6" /><circle className="hz-star" cx="326" cy="12" r="1.3" /><circle className="hz-star" cx="262" cy="20" r="1.2" /></>
      ) : level === "giallo" ? (
        <><circle className="hz-sun" cx="300" cy="15" r="11" /><path className="hz-cloud" d="M252 9a6 6 0 0 1 11.6-1.900a4.900 4.900 0 0 1 7.100 4.100a4.100 4.100 0 0 1-.700 8.200h-17.300a5.200 5.200 0 0 1-.700-10.400z" /></>
      ) : level === "verde" ? (
        <circle className="hz-sun" cx="300" cy="14" r="11" />
      ) : <circle className="hz-sun off" cx="300" cy="14" r="11" />}
      <path className="hz-far" d="M0 72V56C40 44 70 52 104 48S168 34 206 44S276 58 312 50S346 46 360 48V72z" />
      <path className="hz-near" d="M0 72V60C36 50 60 58 96 54S150 40 190 48S262 64 300 56S340 50 360 54V72z" />
      <path className="hz-trail" d="M18 67C70 67 96 58 140 56S190 52 206 45" />
      <circle className="hz-top" cx="206" cy="44" r="3.6" />
    </svg>
  );
}
