import { NextResponse } from "next/server";
import { relayExchange } from "@/lib/garmin";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
/** Gira in Virginia (iad1): da lì lo scambio del token Garmin funziona anche quando dall'Irlanda risponde 500. */
export const preferredRegion = "iad1";

/** Risponde solo con esito, stato HTTP e regione: nessun token e nessuna chiave. Al massimo un tentativo vero ogni 10 minuti. */
export async function GET() {
  try { return NextResponse.json(await relayExchange()); }
  catch { return NextResponse.json({ ok: false, status: 0, region: process.env.VERCEL_REGION ?? "", at: Date.now() }, { status: 500 }); }
}
