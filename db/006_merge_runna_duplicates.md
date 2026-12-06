# 006 – Unione dei doppioni Runna (6 dic 2026)

Applicata in produzione con la migrazione `006_merge_runna_duplicates` più un secondo passaggio per le sedute senza distanza.
59 sedute Runna senza id Garmin (nov 2025 – set 2026) erano state registrate come attività separate, con l'orario spostato di
1, 2 o 3 ore intere (fuso sbagliato nel calendario Runna): ogni corsa contava due volte nei volumi.

- La riga della fonte Runna è stata spostata sull'attività Garmin/Strava corrispondente (scarto di ore intere, distanza ±1,5%).
- Le attività Runna rimaste vuote sono state nascoste (`hidden = true`), non cancellate.
- Le coppie sono in `sport.dedup_log` (runna_activity_id → target_activity_id, scarto in secondi): l'operazione si può annullare.
- "Acquisire forza muscolare" (24/03/2026) era registrata come corsa: ora è `strength`.
- Da ora `src/lib/runna.ts` collega da solo le sedute senza id Garmin con la stessa regola, e mappa le sedute di forza su `strength`.
