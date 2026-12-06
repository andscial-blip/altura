import { V3Nav, V3Top } from "@/components/v3/Nav";
import { SW } from "@/components/SW";
import "../(v3)/v3/v3.css";
import "./veste.css";

/** Le pagine di dettaglio: stessa barra e stessa veste della nuova interfaccia, contenuti di sempre. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell veste">
      <a href="#contenuto" className="skip">Vai al contenuto</a>
      <V3Top />
      <main className="page" id="contenuto">{children}</main>
      <V3Nav />
      <SW />
    </div>
  );
}
