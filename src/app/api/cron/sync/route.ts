import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { syncAll } from "@/lib/sync";
import { invalidate } from "@/lib/cache";
import { sendDaily } from "@/lib/push";

export const preferredRegion = "dub1";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Cron giornaliero di Vercel: Vercel invia "Authorization: Bearer CRON_SECRET". */
export async function GET(req: NextRequest) {
  const want = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  const ok = !!want && got.length === want.length + 7 && timingSafeEqual(Buffer.from(got), Buffer.from(`Bearer ${want}`));
  if (!ok) return NextResponse.json({ error: "non autorizzato" }, { status: 401 });
  const res = await syncAll({ budgetMs: 50_000 });
  invalidate();
  // notifiche del mattino: un errore qui non deve far fallire la sincronizzazione
  const push = await sendDaily().catch(() => ({ notes: [], sent: 0, error: true }));
  return NextResponse.json({ ...res, push });
}
