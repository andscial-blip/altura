import { describe, expect, it } from "vitest";
import { syncAlerts } from "@/lib/sync-health";

const now = Date.parse("2026-12-06T06:00:00Z");
describe("stato delle sincronizzazioni", () => {
  it("segnala Garmin fermo da più di 30 ore, con l'errore", () => {
    const a = syncAlerts([{ source: "garmin", last_ok: "2026-12-03T03:53:00Z", last_run: "2026-12-06T05:15:00Z", last_status: "error", last_message: "Servizio token Garmin non disponibile (500)." }], now);
    expect(a).toHaveLength(1);
    expect(a[0].text).toContain("dal 3 dic");
    expect(a[0].text).toContain("(500)");
    expect(a[0].text).toContain("Strava");
  });
  it("niente avviso se l'ultima riuscita è recente", () => {
    expect(syncAlerts([{ source: "strava", last_ok: "2026-12-06T05:15:00Z", last_run: "2026-12-06T05:15:00Z", last_status: "ok", last_message: null }], now)).toEqual([]);
  });
  it("Apple Salute ha più margine (4 giorni)", () => {
    expect(syncAlerts([{ source: "apple_health", last_ok: "2026-12-04T04:00:00Z", last_run: "2026-12-04T04:00:00Z", last_status: "ok", last_message: null }], now)).toEqual([]);
    expect(syncAlerts([{ source: "apple_health", last_ok: "2026-11-29T04:00:00Z", last_run: "2026-11-29T04:00:00Z", last_status: "ok", last_message: null }], now)).toHaveLength(1);
  });
  it("fonti sconosciute o mai usate: ignorate", () => {
    expect(syncAlerts([{ source: "altro", last_ok: null, last_run: "2026-12-01T00:00:00Z", last_status: "error", last_message: "x" }], now)).toEqual([]);
    expect(syncAlerts([{ source: "garmin", last_ok: null, last_run: null, last_status: null, last_message: null }], now)).toEqual([]);
  });
});
