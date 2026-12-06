import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, morningNote, plan, syncNote, weeklyNote } from "@/lib/notify";

describe("notifiche", () => {
  const morning = morningNote({ level: "giallo", title: "Un segnale da tenere d'occhio: sonno.", session: "Lungo da 10 km", warn: [] });
  it("mattino: giudizio e seduta", () => {
    expect(morning.title).toBe("Altura · Prudenza");
    expect(morning.body).toBe("Un segnale da tenere d'occhio: sonno. Oggi: Lungo da 10 km.");
    expect(morningNote({ level: "na", title: "x", session: null, warn: [] }).body).toContain("rispondi");
  });
  it("fonti ferme: null se tutto a posto", () => {
    expect(syncNote([])).toBeNull();
    expect(syncNote([{ label: "Garmin", since: "3 dic" }])!.body).toContain("Garmin dal 3 dic");
  });
  it("piano del giorno: preferenze, lunedì, fermo già segnalato", () => {
    const sync = syncNote([{ label: "Garmin", since: "3 dic" }]), weekly = weeklyNote(["5 corse, 48 km."]);
    expect(plan({ prefs: DEFAULT_PREFS, isMonday: false, morning, sync, syncAlreadyTold: false, weekly }).map((n) => n.tag)).toEqual(["mattino", "sync"]);
    expect(plan({ prefs: DEFAULT_PREFS, isMonday: false, morning, sync, syncAlreadyTold: true, weekly }).map((n) => n.tag)).toEqual(["mattino"]);
    expect(plan({ prefs: DEFAULT_PREFS, isMonday: true, morning, sync, syncAlreadyTold: true, weekly }).map((n) => n.tag)).toEqual(["mattino", "sync", "settimana"]);
    expect(plan({ prefs: { morning: false, sync: false, weekly: true }, isMonday: true, morning, sync, syncAlreadyTold: false, weekly }).map((n) => n.tag)).toEqual(["settimana"]);
  });
  it("testi lunghi tagliati", () => expect(weeklyNote(["a".repeat(300)])!.body.length).toBe(180));
});
