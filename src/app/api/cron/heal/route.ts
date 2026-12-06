import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { syncAll } from "@/lib/sync";
import { invalidate } from "@/lib/cache";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Riparazione automatica: fa partire una sincronizzazione solo se Garmin è fermo da più di 6 ore,
 * e non più di una volta ogni 10 minuti. Quando Garmin funziona non fa nulla. Risponde solo con gli stati.
 */
export async function GET() {
  const r = await q<{ ok_h: number | null; run_min: number | null }>(
    `select extract(epoch from now() - max(started_at) filter (where status in ('ok','partial')))/3600 as ok_h,
            extract(epoch from now() - max(started_at))/60 as run_min from sport.sync_runs where source = 'garmin'`);
  const okH = r[0]?.ok_h === null ? Infinity : Number(r[0]?.ok_h), runMin = r[0]?.run_min === null ? Infinity : Number(r[0]?.run_min);
  if (okH < 6) return NextResponse.json({ ran: false, why: "Garmin aggiornato" });
  if (runMin < 10) return NextResponse.json({ ran: false, why: "tentativo recente" });
  const res = (await syncAll({ budgetMs: 50_000 })) as Record<string, { status?: string }>;
  invalidate();
  return NextResponse.json({ ran: true, region: process.env.VERCEL_REGION ?? "", status: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v?.status ?? "?"])) });
}
