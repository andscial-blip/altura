import { NextResponse } from "next/server";
import { pushConfigured, sendAll } from "@/lib/push";

export const preferredRegion = "dub1";

export const dynamic = "force-dynamic";
/** Invia una notifica di prova a tutti i dispositivi abbonati. Richiede la sessione (vedi proxy). */
export async function POST() {
  if (!pushConfigured()) return NextResponse.json({ error: "notifiche non configurate sul server" }, { status: 503 });
  const r = await sendAll({ title: "Altura · Prova", body: "Le notifiche funzionano su questo dispositivo.", url: "/", tag: "prova" });
  return NextResponse.json(r);
}
