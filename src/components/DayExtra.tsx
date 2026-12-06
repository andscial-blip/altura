import { saveExtra } from "@/app/(app)/actions";

export type Extra = Record<string, number | boolean | null>;
const SCALES: { key: string; label: string; lo: string; hi: string }[] = [
  { key: "energy", label: "Energia", lo: "scarico", hi: "pieno" },
  { key: "soreness", label: "Dolori muscolari", lo: "nessuno", hi: "forti" },
  { key: "motivation", label: "Motivazione", lo: "bassa", hi: "alta" },
];
const FOOD = [{ v: 1, t: "Poco o male" }, { v: 2, t: "Normale" }, { v: 3, t: "Bene" }];

/** Diario esteso: pochi tocchi, tutto facoltativo. Niente calorie: serve a leggere il rapporto tra abitudini, allenamento e recupero. */
import { AutoSave } from "@/components/AutoSave";

export function DayExtra({ day, extra }: { day: string; extra: Extra }) {
  return (
    <form action={saveExtra} className="dayextra" autoComplete="off">
      <input type="hidden" name="day" value={day} />
      {SCALES.map((s) => (
        <fieldset key={s.key} className="scale">
          <legend>{s.label} <span className="note">(1 {s.lo}, 5 {s.hi})</span></legend>
          <div className="opts">
            {[1, 2, 3, 4, 5].map((v) => <label key={v}><input type="radio" name={s.key} value={v} defaultChecked={extra[s.key] === v} /><span>{v}</span></label>)}
          </div>
        </fieldset>
      ))}
      <fieldset className="scale">
        <legend>Come hai mangiato</legend>
        <div className="opts wide">
          {FOOD.map((f) => <label key={f.v}><input type="radio" name="food" value={f.v} defaultChecked={extra.food === f.v} /><span>{f.t}</span></label>)}
        </div>
      </fieldset>
      <label className="chk"><input type="checkbox" name="carbs" value="1" defaultChecked={extra.carbs === true} /><span>Carboidrati prima o dopo l&apos;allenamento</span></label>
      <div className="water">
        <label htmlFor="water">Acqua <span className="note">(litri, circa)</span></label>
        <input id="water" name="water" type="text" inputMode="decimal" pattern="[0-9]([.,][0-9])?" placeholder="2,0" defaultValue={typeof extra.water === "number" ? String(extra.water).replace(".", ",") : ""} />
      </div>
      <AutoSave />
      <button type="submit" className="btn sm save-btn">Salva</button>
    </form>
  );
}
