import { V3Nav } from "@/components/v3/Nav";
import { SW } from "@/components/SW";
import "./v3.css";

/** Nuova Altura: quattro sezioni, una frase in cima a ogni schermata, un protagonista per pagina. */
export default function V3Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="v3">
      <a href="#contenuto" className="v3-skip">Vai al contenuto</a>
      <main id="contenuto">{children}</main>
      <V3Nav />
      <SW />
    </div>
  );
}
