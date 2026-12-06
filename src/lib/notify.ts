/**
 * Testi delle notifiche (Altura 2.0). Funzioni pure, testate in tests/notify.test.ts: una notifica dice solo ciò che i dati dicono.
 */
export type NotifyPrefs = { morning: boolean; sync: boolean; weekly: boolean };
export const DEFAULT_PREFS: NotifyPrefs = { morning: true, sync: true, weekly: true };
export type Note = { title: string; body: string; url: string; tag: string };

const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…");

/** Riepilogo del mattino: giudizio del recupero e seduta del giorno. Senza dati del recupero invita a rispondere alla domanda. */
export function morningNote(i: { level: "verde" | "giallo" | "rosso" | "na"; title: string; session: string | null; warn: string[] }): Note {
  const head = i.level === "verde" ? "Via libera" : i.level === "giallo" ? "Prudenza" : i.level === "rosso" ? "Recupero" : "Buongiorno";
  const parts = [i.level === "na" ? "Dati del recupero non ancora arrivati: rispondi a «come ti senti»." : i.title, i.session ? `Oggi: ${i.session}.` : "Oggi nessuna seduta in programma."];
  return { title: `Altura · ${head}`, body: cut(parts.join(" "), 180), url: "/", tag: "mattino" };
}

/** Fonti ferme: una sola notifica con l'elenco. Null se non c'è niente da segnalare. */
export function syncNote(alerts: { label: string; since: string | null }[]): Note | null {
  if (!alerts.length) return null;
  return { title: "Altura · Sincronizzazione ferma", body: cut(alerts.map((a) => `${a.label}${a.since ? ` dal ${a.since}` : ""}`).join(", ") + ". Apri le Impostazioni per i dettagli.", 180), url: "/impostazioni", tag: "sync" };
}

/** Sintesi della settimana (il lunedì): la prima frase del riepilogo. */
export function weeklyNote(lines: string[]): Note | null {
  if (!lines.length) return null;
  return { title: "Altura · La settimana scorsa", body: cut(lines[0], 180), url: "/coach", tag: "settimana" };
}

/** Quali notifiche partono oggi, in ordine. Le fonti ferme si segnalano una volta sola per fermo (quando compaiono) e poi ogni lunedì. */
export function plan(i: { prefs: NotifyPrefs; isMonday: boolean; morning: Note; sync: Note | null; syncAlreadyTold: boolean; weekly: Note | null }): Note[] {
  const out: Note[] = [];
  if (i.prefs.morning) out.push(i.morning);
  if (i.prefs.sync && i.sync && (!i.syncAlreadyTold || i.isMonday)) out.push(i.sync);
  if (i.prefs.weekly && i.isMonday && i.weekly) out.push(i.weekly);
  return out;
}
