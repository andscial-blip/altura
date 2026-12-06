import { loadAdvice, peak } from "@/lib/training";
import { addDays, monday } from "@/lib/dates";

type Act = { day: string; sport: string; dist: number };
type Plan = { day: string; state: string; km: string | null; type?: string | null };
export const RUN = ["run", "trail_run", "treadmill"];

/**
 * Lo stato della settimana di corsa, calcolato una volta sola per Oggi e Piano: chilometri fatti, ancora in programma,
 * media delle quattro settimane precedenti e consiglio sul carico. Servono le uscite da almeno 35 giorni prima di oggi.
 */
export function weekState<A extends Act, P extends Plan>(today: string, acts: A[], plan: P[]) {
  const mon = monday(today);
  const kmIn = (from: string, to: string) => acts.filter((a) => RUN.includes(a.sport) && a.day >= from && a.day < to).reduce((x, a) => x + a.dist, 0) / 1000;
  const doneToday = acts.filter((a) => a.day === today && RUN.includes(a.sport));
  const todays = doneToday.length ? null : plan.find((p) => p.day === today && p.state === "programmato") ?? null;
  const todayKm = todays?.km ? Number(todays.km) : null;
  const done = kmIn(mon, addDays(mon, 7));
  const todo = plan.filter((p) => p.state === "programmato" && p.day >= today && p.day <= addDays(mon, 6) && !(p.day === today && doneToday.length)).reduce((x, p) => x + Number(p.km ?? 0), 0);
  const prev4 = [4, 3, 2, 1].map((k) => kmIn(addDays(mon, -7 * k), addDays(mon, -7 * (k - 1))));
  const avg4 = prev4.filter((x) => x > 0).length >= 3 ? prev4.reduce((a, b) => a + b, 0) / 4 : null;
  const pk = todayKm ? peak(acts.filter((a) => RUN.includes(a.sport)).map((a) => ({ day: a.day, dist: a.dist })), today, todayKm * 1000) : null;
  const la = loadAdvice({ doneKm: done, plannedKm: todo, avg4, todayKm, todayType: todays?.type ?? null, peakPct: pk?.pct ?? null });
  return { mon, doneToday, todays, todayKm, done, todo, avg4, la, pk };
}
