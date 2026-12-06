import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Mark, Wordmark } from "@/components/Mark";

/**
 * Barra superiore del telefono: marchio a sinistra (torna a Oggi), icone a destra. Su desktop non c'è
 * (marchio e sezioni stanno nella barra laterale). Il titolo sta sempre su una riga sua, sotto.
 */
export function TopBar({ dark = false, children }: { dark?: boolean; children?: React.ReactNode }) {
  return (
    <div className="topbar">
      <Link href="/" className="logo" aria-label="Altura, vai a Oggi">
        <Mark size={30} tone={dark ? "aqua" : "ink"} />
        <Wordmark height={19} color={dark ? "var(--on-night)" : "currentColor"} />
      </Link>
      <div className="tb">{children}<MobileTools /></div>
    </div>
  );
}

/**
 * Intestazione colorata (variante Luce): la tinta segue il giudizio (verde, giallo, lilla, neutro),
 * con sezione, titolo grande, una riga di testo e fino a tre numeri in riga.
 */
export function Hero({ level, eyebrow, title, sub, stats, back, children }: {
  icon?: string; level: string; eyebrow: string; title: React.ReactNode; sub?: React.ReactNode; back?: { href: string; label: string };
  stats?: { label: string; value: string; unit?: string; note?: string; state?: "ok" | "warn" | "na" }[]; children?: React.ReactNode;
}) {
  return (
    <header className="band-dark" data-level={level}>
      <Apri back={back} data={eyebrow} title={title} sub={sub} />
      {stats && stats.length > 0 && (
        <div className="vitals" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
          {stats.map((x) => <div key={x.label}><span className="l">{x.label}</span><span className="v"><Num v={x.value} unit={x.unit} /></span>{x.note && <span className={`s ${x.state ?? ""}`}>{x.note}</span>}</div>)}
        </div>
      )}
      {children}
    </header>
  );
}

/** Apertura comune: ritorno, riga di contesto, titolo a frase, spiegazione. Stessa forma delle quattro schermate principali. */
function Apri({ back, data, title, sub }: { back?: { href: string; label: string }; data?: string; title: React.ReactNode; sub?: React.ReactNode }) {
  const t = typeof title === "string" && !/[.!?:]$/.test(title) ? `${title}.` : title;
  return (
    <div className="v3 dentro"><div className="pad">
      {back && <Link href={back.href} className="indietro"><svg className="v3-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 6l-6 6 6 6" /></svg>{back.label}</Link>}
      {data && <p className="data">{data.replace(/ · /g, ", ")}</p>}
      <h1>{t}</h1>
      {sub && <p className="perche">{sub}</p>}
    </div></div>
  );
}

/** Intestazione di pagina: barra del telefono, poi ritorno, titolo, sottotitolo e azioni. */
export function Head({ title, sub, back, acts, top }: {
  title: React.ReactNode; sub?: React.ReactNode; back?: { href: string; label: string }; acts?: React.ReactNode; top?: React.ReactNode; icon?: string;
}) {
  return (
    <header className="head band-dark" data-level="na">
      <Apri back={back} title={title} sub={sub} />
      {(acts || top) && <div className="acts apri-acts">{top}{acts}</div>}
    </header>
  );
}

export function MobileTools() {
  return (
    <>
            <Link href="/impostazioni" className="iconbtn" aria-label="Impostazioni"><Icon name="settings" size={20} /></Link>
    </>
  );
}

/** Valore numerico: cifre in Barlow Condensed, unità e separatori ("h", "min", "/km") in Barlow più piccolo. */
export function Num({ v, unit }: { v: string; unit?: string }) {
  const parts = v.split(/(-?[\d][\d.,:]*)/).filter((p) => p !== "");
  return (
    <span className="nv">
      {parts.map((p, i) => (/^-?\d/.test(p) ? <span key={i} className="dg">{p}</span> : p.trim() ? <span key={i} className="u">{p.trim()}</span> : null))}
      {unit && <span className="u">{unit}</span>}
    </span>
  );
}

/** Riquadro indicatore. */
export function Kpi({ label, icon, value, unit, delta, foot, dark, children }: {
  label: string; icon?: string; value: React.ReactNode; unit?: string; delta?: { text: string; dir: "up" | "dn" | "ne" } | null; foot?: React.ReactNode; dark?: boolean; children?: React.ReactNode;
}) {
  return (
    <div className={`kpi${dark ? " dark" : ""}`}>
      <div className="l">{icon && <Icon name={icon} size={14} />}{label}</div>
      <div className="v">{typeof value === "string" ? <Num v={value} unit={unit} /> : value}</div>
      {(delta || foot) && <div className="d"><span>{foot}</span>{delta && <span className={delta.dir}>{delta.text}</span>}</div>}
      {children}
    </div>
  );
}

/** Scheda con intestazione. */
export function Card({ title, icon, aside, children, className = "", id }: { title?: React.ReactNode; icon?: string; aside?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section className={`card ${className}`} id={id} aria-label={typeof title === "string" ? title : undefined}>
      {(title || aside) && <div className="card-h"><h2>{icon && <Icon name={icon} size={16} />}{title}</h2>{aside && <div className="aside">{aside}</div>}</div>}
      {children}
    </section>
  );
}

/** Stato vuoto: icona, titolo, spiegazione e, se c'è, l'azione che lo risolve. */
export function Empty({ icon = "activity", title, text, action, inline = false }: { icon?: string; title: string; text?: React.ReactNode; action?: { href: string; label: string }; inline?: boolean }) {
  return (
    <div className={`es${inline ? " inline" : ""}`} role="status">
      {inline ? <span className="ic" aria-hidden="true"><Icon name={icon} size={18} /></span>
        : <svg className="es-trail" viewBox="0 0 160 56" aria-hidden="true"><path d="M8 46C56 46 84 14 152 10" className="tr-all" /><path d="M8 46C30 46 48 39 66 30" className="tr-done" /><circle cx="66" cy="30" r="5" className="tr-now" /><circle cx="152" cy="10" r="5" className="tr-top" /></svg>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && <Link href={action.href} className="btn sm">{action.label}</Link>}
    </div>
  );
}

/** Legenda. */
export function Legend({ items }: { items: { label: string; color: string; line?: boolean; dash?: boolean }[] }) {
  if (items.length <= 1) return null;   // una sola serie: la dice già il titolo
  return (
    <div className="legend">
      {items.map((i) => <span key={i.label}><i className={i.line ? "ln" : undefined} style={{ background: i.dash ? `repeating-linear-gradient(90deg, ${i.color} 0 4px, transparent 4px 7px)` : i.color }} />{i.label}</span>)}
    </div>
  );
}

/** Segmentato a link (filtri in URL). */
export function Seg({ items, label, className = "" }: { items: { href: string; label: React.ReactNode; on: boolean }[]; label: string; className?: string }) {
  return (
    <nav className={`seg ${className}`} aria-label={label}>
      {items.map((i) => <Link key={i.href} href={i.href} aria-current={i.on ? "true" : undefined} scroll={false}>{i.label}</Link>)}
    </nav>
  );
}

/** Spiegazione a richiesta: un pulsante "i" che apre un riquadro (metodo, fonti, limiti) invece dei paragrafi sotto i grafici. */
export function Info({ title = "Come si calcola", children }: { title?: string; children: React.ReactNode }) {
  return (
    <details className="info">
      <summary aria-label={title} title={title}><span aria-hidden="true">i</span></summary>
      <div className="infobox" role="note"><b>{title}</b>{children}</div>
    </details>
  );
}

/** Giudizio in una riga, con il pallino del semaforo. */
export function Verdict({ level, children, sub }: { level: "verde" | "giallo" | "rosso" | "na"; children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className={`verdict-b v-${level}`}>
      <p className="vt"><span className="dotl" aria-hidden="true" />{children}</p>
      {sub && <p className="vs">{sub}</p>}
    </div>
  );
}
