import { describe, expect, it } from "vitest";
import { mergeShoes, shoeState } from "@/lib/gear";

describe("scarpe", () => {
  it("sotto i 600 km va bene, da 600 avvisa, da 800 sono da cambiare", () => {
    expect(shoeState(267).level).toBe("ok");
    expect(shoeState(267).text).toBe("ancora circa 530 km");
    expect(shoeState(600).level).toBe("warn");
    expect(shoeState(812).level).toBe("end");
    expect(shoeState(812).pct).toBe(100);
  });
  it("unisce tenendo i km della lettura più recente", () => {
    const r = mergeShoes([{ id: "a", name: "Rebel", km: 480, last: "2026-11-30" }, { id: "b", name: "1080", km: 260, last: "2026-11-20" }], [{ id: "a", name: "Rebel", km: 495, last: "2026-12-05" }]);
    expect(r[0]).toEqual({ id: "a", name: "Rebel", km: 495, last: "2026-12-05" });
    expect(r[1].id).toBe("b");
  });
});

import { hm } from "@/lib/fmt";
describe("ore e minuti", () => {
  it("non scrive mai 60 minuti", () => {
    expect(hm(3599)).toBe("1 h 00");
    expect(hm(7170)).toBe("2 h 00");
    expect(hm(59 * 60 + 40)).toBe("1 h 00");
    expect(hm(1800)).toBe("30 min");
  });
});

import { loadAdvice } from "@/lib/training";
describe("consiglio sul carico", () => {
  it("entro il +30% non dice nulla", () => {
    expect(loadAdvice({ doneKm: 40, plannedKm: 15, avg4: 48, todayKm: 15 })).toMatchObject({ heavy: false, cutTo: null, text: null });
  });
  it("oltre il +30% accorcia la seduta di oggi quanto basta", () => {
    const r = loadAdvice({ doneKm: 46.5, plannedKm: 16, avg4: 44, todayKm: 16 });
    expect(r.heavy).toBe(true); expect(r.cutTo).toBe(12); expect(r.text).toBe("Oggi fermati a 12 km invece di 16.");
    // un taglio di un solo chilometro non vale un avviso sulla seduta
    expect(loadAdvice({ doneKm: 47, plannedKm: 16, avg4: 48, todayKm: 16 }).cutTo).toBeNull();
  });
  it("non scende mai sotto i tre quarti della seduta", () => {
    expect(loadAdvice({ doneKm: 70, plannedKm: 16, avg4: 48, todayKm: 16 }).cutTo).toBe(12);
  });
  it("senza seduta lunga oggi consiglia di accorciare i facili", () => {
    expect(loadAdvice({ doneKm: 60, plannedKm: 10, avg4: 48, todayKm: 5 }).text).toBe("Accorcia una o due uscite facili.");
    expect(loadAdvice({ doneKm: 60, plannedKm: 10, avg4: null, todayKm: 10 }).heavy).toBe(false);
  });
});
