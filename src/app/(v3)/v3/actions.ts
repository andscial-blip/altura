"use server";
import { revalidatePath } from "next/cache";
import { setSetting } from "@/lib/db";
import { todayLocal } from "@/lib/fmt";

/** La scelta sulla seduta di oggi (accorciata o intera). Registra solo la decisione: non scrive su Runna né sull'orologio. */
export async function chooseKm(fd: FormData) {
  const km = Number(fd.get("km"));
  if (fd.get("annulla") === "1") await setSetting("today_choice", { day: todayLocal(), km: null });
  else if (Number.isFinite(km) && km > 0 && km < 100) await setSetting("today_choice", { day: todayLocal(), km });
  revalidatePath("/v3", "layout");
}
