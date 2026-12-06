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
