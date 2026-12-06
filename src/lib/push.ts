import "server-only";
import webpush from "web-push";
import { getSetting, q, setSetting } from "@/lib/db";
import { bodyData } from "@/lib/body-server";
import { planned, runsCtx, syncHealth } from "@/lib/queries";
import { syncAlerts } from "@/lib/sync-health";
import { weekSummary } from "@/lib/analysis";
import { DEFAULT_PREFS, morningNote, plan, syncNote, weeklyNote, type Note, type NotifyPrefs } from "@/lib/notify";
import { addDays, monday } from "@/lib/dates";
import { todayLocal } from "@/lib/fmt";

/**
 * Notifiche push (standard Web Push, chiavi VAPID). La chiave privata sta solo nelle variabili d'ambiente del server;
 * gli abbonamenti dei dispositivi stanno in sport.push_subs. Un abbonamento scaduto (404/410) viene eliminato.
 */
export const pushConfigured = () => !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY;

function setup() {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://altura-edge.vercel.app", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
}

export async function prefs(): Promise<NotifyPrefs> { return { ...DEFAULT_PREFS, ...((await getSetting<Partial<NotifyPrefs>>("notify")) ?? {}) }; }
export async function subsCount(): Promise<number> { const r = await q<{ n: number }>("select count(*)::int as n from sport.push_subs"); return r[0]?.n ?? 0; }

export async function saveSub(s: { endpoint: string; p256dh: string; auth: string; label: string | null }) {
  await q(`insert into sport.push_subs(endpoint, p256dh, auth, label) values ($1,$2,$3,$4)
           on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label`, [s.endpoint, s.p256dh, s.auth, s.label]);
}
export async function removeSub(endpoint: string) { await q("delete from sport.push_subs where endpoint = $1", [endpoint]); }

export async function sendAll(n: Note): Promise<{ sent: number; removed: number; failed: number }> {
  const res = { sent: 0, removed: 0, failed: 0 };
  if (!pushConfigured()) return res;
  setup();
  const subs = await q<{ endpoint: string; p256dh: string; auth: string }>("select endpoint, p256dh, auth from sport.push_subs");
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(n), { TTL: 6 * 3600, urgency: "normal" });
      await q("update sport.push_subs set last_ok = now() where endpoint = $1", [s.endpoint]);
      res.sent++;
    } catch (e) {
      const code = (e as { statusCode?: number })?.statusCode;
      if (code === 404 || code === 410) { await removeSub(s.endpoint); res.removed++; } else res.failed++;
    }
  }
  return res;
}

/** Notifiche del giorno, dopo la sincronizzazione del mattino. */
export async function sendDaily(): Promise<{ notes: string[]; sent: number }> {
  if (!pushConfigured() || (await subsCount()) === 0) return { notes: [], sent: 0 };
  const today = todayLocal(), mon = monday(today);
  const [body, health, p, rows, plans] = await Promise.all([bodyData(today), syncHealth(), prefs(), runsCtx(addDays(mon, -36)), planned(addDays(mon, -7), today)]);
  const alerts = syncAlerts(health);
  const told = (await getSetting<string[]>("notify_sync_told")) ?? [];
  const key = alerts.map((a) => `${a.source}:${a.since ?? ""}`).sort();
  const kmIn = (a: string, b: string) => rows.filter((r) => r.day >= a && r.day < b).reduce((s, r) => s + r.dist, 0) / 1000;
  const w0 = addDays(mon, -7), lw = rows.filter((r) => r.day >= w0 && r.day < mon);
  const prev = [5, 4, 3, 2].map((i) => kmIn(addDays(mon, -7 * i), addDays(mon, -7 * (i - 1))));
  const lwPlan = plans.filter((x) => x.day >= w0 && x.day < mon && x.state !== "rimosso");
  const lines = lw.length ? weekSummary({
    km: kmIn(w0, mon), avg4: prev.filter((x) => x > 0).length >= 3 ? prev.reduce((a, b) => a + b, 0) / 4 : null, runs: lw.length, hours: lw.reduce((s, r) => s + r.time, 0) / 3600, longest: lw.reduce((m, r) => Math.max(m, r.dist), 0) / 1000,
    planned: lwPlan.length, done: lwPlan.filter((x) => x.state === "completato" || x.completed_activity).length, easyPct: null, rhr: null, rhrPrev: null, hrv: null, hrvPrev: null, sleepH: null,
  }) : [];
  const notes = plan({
    prefs: p, isMonday: today === mon,
    morning: morningNote({ level: body.r.level, title: body.r.title, session: body.session && body.session.state === "programmato" ? body.session.title : null, warn: [] }),
    sync: syncNote(alerts), syncAlreadyTold: key.length > 0 && key.every((k) => told.includes(k)), weekly: weeklyNote(lines),
  });
  let sent = 0;
  for (const n of notes) sent += (await sendAll(n)).sent;
  await setSetting("notify_sync_told", key);
  return { notes: notes.map((n) => n.tag), sent };
}
