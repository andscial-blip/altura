import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

export const preferredRegion = "dub1";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  return res;
}
