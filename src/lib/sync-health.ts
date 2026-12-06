/**
 * Stato delle sincronizzazioni: segnala una fonte ferma, così l'app non mostra dati vecchi come se fossero di oggi.
 * Funzione pura, testata in tests/sync-health.test.ts.
 */
export type SyncRow = { source: string; last_ok: string | null; last_run: string | null; last_status: string | null; last_message: string | null };
export type SyncAlert = { source: string; label: string; since: string | null; text: string };

export const SOURCE_LABEL: Record<string, string> = { garmin: "Garmin", strava: "Strava", runna: "Runna", apple_health: "Apple Salute" };

/** Ore oltre le quali una fonte è considerata ferma. Apple Salute arriva da un Comando rapido, più irregolare. */
const STALE_H: Record<string, number> = { garmin: 30, strava: 30, runna: 30, apple_health: 96 };

const fmtDay = (iso: string) => new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "Indian/Antananarivo" }).format(new Date(iso));

export function syncAlerts(rows: SyncRow[], now = Date.now()): SyncAlert[] {
  const out: SyncAlert[] = [];
  for (const r of rows) {
    const limit = STALE_H[r.source];
    if (!limit || !r.last_run) continue;
    const okAge = r.last_ok ? (now - Date.parse(r.last_ok)) / 3_600_000 : Infinity;
    if (okAge <= limit) continue;
    const label = SOURCE_LABEL[r.source] ?? r.source;
    const since = r.last_ok ? fmtDay(r.last_ok) : null;
    const why = r.last_status === "error" && r.last_message ? ` Ultimo errore: ${r.last_message.replace(/\.$/, "")}.` : "";
    const effect = r.source === "garmin" ? " Le attività arrivano da Strava; mancano sonno, variabilità e battito a riposo." : "";
    out.push({ source: r.source, label, since, text: `${label} non si aggiorna${since ? ` dal ${since}` : ""}.${effect}${why}` });
  }
  return out;
}
