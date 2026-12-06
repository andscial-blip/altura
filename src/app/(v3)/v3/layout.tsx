import localFont from "next/font/local";
import { V3Nav } from "@/components/v3/Nav";
import { SW } from "@/components/SW";
import "./v3.css";

// Bricolage Grotesque (SIL Open Font License), variabile su peso e larghezza, servito dall'app stessa.
const bricolage = localFont({
  src: "../../../fonts/Bricolage-latin.woff2",
  weight: "200 800", style: "normal", display: "swap", variable: "--font-v3",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

/** Nuova Altura: quattro sezioni, una frase in cima a ogni schermata, un protagonista per pagina. */
export default function V3Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`v3 ${bricolage.variable}`}>
      <a href="#contenuto" className="v3-skip">Vai al contenuto</a>
      <main id="contenuto">{children}</main>
      <V3Nav />
      <SW />
    </div>
  );
}
