"use client";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * Salvataggio automatico: messo dentro un modulo, lo invia da solo a ogni modifica (mezzo secondo dopo l'ultima)
 * e nasconde il pulsante "Salva", che resta visibile solo senza JavaScript. Mostra "Salvato" quando l'invio è finito.
 */
export function AutoSave() {
  const ref = useRef<HTMLSpanElement>(null);
  const { pending } = useFormStatus();
  const [sent, setSent] = useState<string | null>(null);
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    form.dataset.auto = "1";
    let t: ReturnType<typeof setTimeout> | null = null;
    const go = () => {
      if (t) clearTimeout(t);
      t = setTimeout(() => {
        if (!form.checkValidity()) return;
        setSent(new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }));
        form.requestSubmit((form.querySelector("[data-autosubmit]") as HTMLElement | null) ?? undefined);
      }, 500);
    };
    form.addEventListener("change", go);
    return () => { form.removeEventListener("change", go); if (t) clearTimeout(t); };
  }, []);
  return <span ref={ref} className="autosave" role="status" aria-live="polite">{pending ? "Salvataggio…" : sent ? `Salvato alle ${sent}` : ""}</span>;
}
