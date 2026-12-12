import { eq, desc } from "drizzle-orm";
import db from "@/db/drizzle";
import { subscriptions, userProgress } from "@/db/schema";
export const GRACE_MS = 3 * 86_400_000;
export const ACTIVE_SUBSCRIPTION_STATUSES = ["active","authenticated","charged","resumed"] as const;
export function isSubscriptionActive(status: string | null | undefined, periodEnd: Date | null | undefined, now = Date.now(), graceMs = GRACE_MS): boolean {
  if (!status || !ACTIVE_SUBSCRIPTION_STATUSES.includes(status as (typeof ACTIVE_SUBSCRIPTION_STATUSES)[number])) return false;
  if (!periodEnd) return true;
  return periodEnd.getTime() + graceMs > now;
}
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const sub = await db.query.subscriptions.findFirst({ where: eq(subscriptions.userId, userId), orderBy: (s,{desc: d})=>[d(s.createdAt)] });
  if (isSubscriptionActive(sub?.status, sub?.currentPeriodEnd)) return true;
  const prog = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, userId), columns:{ proUntil:true } });
  return !!prog?.proUntil && prog.proUntil.getTime() > Date.now();
}
export { desc };
