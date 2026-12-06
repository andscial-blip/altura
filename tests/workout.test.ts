import { describe, expect, it } from "vitest";
import { applyCut, blocks, shortTitle } from "@/lib/workout";

describe("seduta a gradoni", () => {
  it("titolo breve", () => {
    expect(shortTitle("lungo", 16, "Lungo progressivo in salita di 16 km")).toBe("Lungo di 16 km");
    expect(shortTitle("facile", 6.4, "6,4km di corsa facile")).toBe("Facile di 6,4 km");
    expect(shortTitle("qualita", 10, "Metà costante, metà corto veloce")).toBe("Metà costante, metà corto veloce");
  });
  it("un solo tratto facile", () => {
    expect(blocks([{ m: 10000, kind: "easy" }])).toEqual([{ km: 10, level: 0, label: "facile" }]);
  });
  it("riscaldamento, due tratti a ritmo, defaticamento", () => {
    const b = blocks([{ m: 500, kind: "warm", limit: 320 }, { m: 4500, kind: "work", pace: 300 }, { m: 4500, kind: "work", pace: 260 }, { s: 90, kind: "rest" }, { m: 500, kind: "cool" }]);
    expect(b.map((x) => x.label)).toEqual(["facile", "5:00", "4:20", "facile"]);
    expect(b.map((x) => x.level)).toEqual([0, 2, 3, 0]);
    expect(b.reduce((a, x) => a + x.km, 0)).toBeCloseTo(10.27, 1);
  });
  it("le ripetute uguali diventano un solo blocco", () => {
    const reps = Array.from({ length: 8 }, () => [{ s: 60, kind: "work" }, { s: 30, kind: "rest" }]).flat();
    const b = blocks([{ m: 1200, kind: "warm" }, ...reps, { m: 1000, kind: "cool" }]);
    expect(b.map((x) => x.label)).toEqual(["facile", "8 × 60 s", "facile"]);
  });
  it("il taglio toglie dalla fine e non cambia il totale", () => {
    const b = applyCut([{ km: 10, level: 0, label: "facile" }, { km: 3, level: 2, label: "4:55" }, { km: 3, level: 3, label: "4:25" }], 12);
    expect(b).toEqual([{ km: 10, level: 0, label: "facile" }, { km: 2, level: 2, label: "4:55" }, { km: 4, level: 0, label: "tolti", cut: true }]);
    expect(applyCut([{ km: 10, level: 0, label: "facile" }], null)).toHaveLength(1);
    expect(applyCut([{ km: 10, level: 0, label: "facile" }], 10)).toHaveLength(1);
  });
});
