import { saveCheckin } from "@/app/(app)/actions";
import { CONTEXT_LABEL, type Context } from "@/lib/readiness";
import { AutoSave } from "@/components/AutoSave";

const FEEL = [{ v: 1, t: "Molto stanco" }, { v: 2, t: "Stanco" }, { v: 3, t: "Normale" }, { v: 4, t: "Bene" }, { v: 5, t: "Benissimo" }];

/**
 * Domanda del mattino: un tocco su 1-5. Il contesto (caldo, viaggio...) si sceglie prima di toccare il numero,
 * oppure si aggiorna dopo con "Salva il contesto". Funziona senza JavaScript (moduli e server action).
 */
export function CheckIn({ feel, context, available, weight = null, lastWeight = null, compact = false }: { compact?: boolean; feel: number | null; context: Context[]; available: boolean; weight?: number | null; lastWeight?: { day: string; value: number } | null }) {
  if (!available) return null;
  // in Oggi, dopo la risposta, resta una riga sola: il modulo completo si apre con "Modifica"
  if (compact && feel) return (
    <details className="ck-done">
      <summary><span className="dot" aria-hidden="true">{feel}</span><span>Stamattina: <b>{FEEL[feel - 1].t.toLowerCase()}</b></span><span className="ed">Modifica</span></summary>
      <CheckIn feel={feel} context={context} available weight={weight} lastWeight={lastWeight} />
    </details>
  );
  return (
    <div className="checkin-wrap">
    <form action={saveCheckin} className="checkin" aria-label="Come ti senti stamattina" autoComplete="off">
      <p className="ck-q">{feel ? <>Stamattina: <b>{FEEL[feel - 1].t.toLowerCase()}</b> ({feel}/5). Puoi cambiarlo.</> : "Come ti senti stamattina?"}</p>
      <div className="ck-feel" role="group" aria-label="Da 1 (molto stanco) a 5 (benissimo)">
        {FEEL.map((f) => <button key={f.v} type="submit" name="feel" value={f.v} aria-pressed={feel === f.v} title={f.t}><b>{f.v}</b><span>{f.t}</span></button>)}
      </div>
      <fieldset className="ck-ctx">
        <legend>Contesto di oggi</legend>
        {(Object.keys(CONTEXT_LABEL) as Context[]).map((c) => (
          <label key={c}><input type="checkbox" name="ctx" value={c} defaultChecked={context.includes(c)} /><span>{CONTEXT_LABEL[c]}</span></label>
        ))}
        {feel && <><AutoSave /><button type="submit" name="keep" value="1" className="btn sm save-btn" data-autosubmit>Salva il contesto</button></>}
      </fieldset>
    </form>
    {/* modulo separato: premere Invio nel campo del peso non deve inviare una risposta 1-5 */}
    <form action={saveCheckin} className="checkin ck-w" aria-label="Peso" autoComplete="off">
      <input type="hidden" name="saveWeight" value="1" />
      <div>
        <label htmlFor="ck-weight">Peso di stamattina <span className="note">(facoltativo, una volta a settimana)</span></label>
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <input id="ck-weight" name="weight" type="text" inputMode="decimal" pattern="[0-9]{2,3}([.,][0-9])?" placeholder={lastWeight ? String(lastWeight.value).replace(".", ",") : "kg"} defaultValue={weight ? String(weight).replace(".", ",") : ""} aria-describedby="ck-weight-h" />
          <button type="submit" className="btn sm save-btn">Salva il peso</button>
        </div>
        <AutoSave />
        <p className="note" id="ck-weight-h">{lastWeight ? `Ultima pesata: ${String(lastWeight.value).replace(".", ",")} kg.` : "Nessuna pesata ancora."}</p>
      </div>
    </form>
    </div>
  );
}
