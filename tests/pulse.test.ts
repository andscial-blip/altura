import { describe, expect, it } from "vitest";
import { pulse } from "@/lib/pulse";
import { addDays } from "@/lib/dates";

describe("tessere delle misure", () => {
  const T = "2026-12-07";
  const s = Array.from({ length: 20 }, (_, i) => ({ day: addDays(T, i - 20), value: 40 + (i % 2) }));   // fino a ieri
  it("dato fermo a ieri: lo dice, e la media non comprende l'ultimo valore", () => {
    const p = pulse([...s, { day: addDays(T, -0), value: 60 }].slice(0, 20), T);
    expect(p).toMatchObject({ last: 41, lastDay: addDays(T, -1), fresh: false });
    expect(p.spark.length).toBe(14);
    expect(p.spark[13]).toBeNull();            // oggi manca: la linea si ferma a ieri
    expect(p.avg).toBeCloseTo((9 * 41 + 10 * 40) / 19, 5);
  });
  it("meno di una settimana di storia: nessuna media", () => {
    expect(pulse(s.slice(-4), T).avg).toBeNull();
    expect(pulse([], T)).toMatchObject({ last: null, fresh: false });
  });
});
