import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { pushConfigured, removeSub, saveSub } from "@/lib/push";

export const preferredRegion = "dub1";

export const dynamic = "force-dynamic";
const Sub = z.object({ endpoint: z.string().url().startsWith("https://").max(1000), keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }), label: z.string().max(80).optional() });

/** Registra (POST) o elimina (DELETE) l'abbonamento alle notifiche di questo dispositivo. Richiede la sessione (vedi proxy). */
export async function POST(req: NextRequest) {
  if (!pushConfigured()) return NextResponse.json({ error: "notifiche non configurate sul server" }, { status: 503 });
  const p = Sub.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "abbonamento non valido" }, { status: 400 });
  await saveSub({ endpoint: p.data.endpoint, p256dh: p.data.keys.p256dh, auth: p.data.keys.auth, label: p.data.label ?? null });
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: NextRequest) {
  const b = (await req.json().catch(() => null)) as { endpoint?: string } | null;
  if (!b?.endpoint) return NextResponse.json({ error: "manca l'abbonamento" }, { status: 400 });
  await removeSub(b.endpoint);
  return NextResponse.json({ ok: true });
}
