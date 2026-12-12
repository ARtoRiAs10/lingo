import { eq, desc } from "drizzle-orm";
import db from "@/db/drizzle";
import { subscriptions, userProgress } from "@/db/schema";
export {
  GRACE_MS,
  ACTIVE_SUBSCRIPTION_STATUSES,
  isSubscriptionActive,
} from "./subscription-status";
import { isSubscriptionActive } from "./subscription-status";
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const sub = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.userId, userId),
    orderBy: (s, { desc: d }) => [d(s.createdAt)],
  });
  if (isSubscriptionActive(sub?.status, sub?.currentPeriodEnd)) return true;
  const prog = await db.query.userProgress.findFirst({
    where: eq(userProgress.userId, userId),
    columns: { proUntil: true },
  });
  return !!prog?.proUntil && prog.proUntil.getTime() > Date.now();
}
export { desc };
