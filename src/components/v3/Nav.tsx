"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mark } from "@/components/Mark";

const ITEMS: { href: string; label: string; under?: string[]; d: React.ReactNode }[] = [
  { href: "/v3", label: "Oggi", under: [], d: <path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M5.5 9.500l1.800 1.800M18.500 9.500l-1.800 1.800" /> },
  { href: "/v3/piano", label: "Piano", under: ["/allenamento", "/piano", "/attivita", "/mappa", "/coach", "/chiedi"], d: <><path d="M6 18.500L11 12l2 2.500L18 6" /><circle cx="6" cy="18.500" r="1.600" fill="currentColor" /><circle cx="18" cy="6" r="1.600" fill="currentColor" /></> },
  { href: "/v3/progressi", label: "Progressi", under: ["/gara", "/forma", "/corpo", "/salute", "/montagna", "/analisi", "/obiettivi"], d: <path d="M3 20l6.500-11 3.500 6 2-3 6 8z" /> },
  { href: "/v3/diario", label: "Diario", under: ["/diario"], d: <path d="M7 4h11v16H7zM7 4H5v16h2M10.500 8.500h4.500M10.500 12h4.500" /> },
];

/** Barra in basso su telefono, in alto accanto al marchio su schermi larghi. */
export function V3Nav() {
  const path = usePathname();
  return (
    <nav className="v3-nav" aria-label="Sezioni">
      <Link href="/v3" className="marca" aria-label="Altura, vai a Oggi"><Mark size={30} tone="ink" />Altura</Link>
      {ITEMS.map((i) => {
        const on = (i.href === "/v3" ? path === "/v3" : path.startsWith(i.href)) || (i.under ?? []).some((u) => path === u || path.startsWith(u + "/"));
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} prefetch>
            <span className="b"><svg className="v3-i" viewBox="0 0 24 24" aria-hidden="true">{i.d}</svg></span>{i.label}
          </Link>
        );
      })}
      <Link href="/impostazioni" className="imp" aria-current={path.startsWith("/impostazioni") ? "page" : undefined}><span className="b"><svg className="v3-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg></span>Impostazioni</Link>
    </nav>
  );
}

export function V3Top() {
  return (
    <header className="v3-top">
      <Link href="/v3" className="brand" aria-label="Altura, vai a Oggi">
<Mark size={30} tone="ink" />
        Altura
      </Link>
      <Link href="/impostazioni" className="ico" aria-label="Impostazioni"><svg className="v3-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg></Link>
    </header>
  );
}
