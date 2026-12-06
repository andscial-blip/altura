"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/** All'apertura chiede una sincronizzazione (il server salta le fonti aggiornate da poco) e, se è arrivato qualcosa, ricarica i dati. */
export function V3Sync() {
  const router = useRouter(), ran = useRef(false);
  useEffect(() => {
    if (ran.current) return; ran.current = true;
    fetch("/api/sync", { method: "POST" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && !j.skipped) router.refresh(); }).catch(() => {});
  }, [router]);
  return null;
}
