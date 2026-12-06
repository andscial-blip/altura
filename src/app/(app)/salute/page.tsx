import { redirect } from "next/navigation";

/** La pagina Salute è confluita in Recupero: i vecchi indirizzi (anche con il periodo) portano lì. */
export default async function Page({ searchParams }: { searchParams: Promise<{ g?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]).toString();
  redirect(`/corpo${q ? `?${q}` : ""}#misure`);
}
