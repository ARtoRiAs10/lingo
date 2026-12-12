"use server";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { subscriptions } from "@/db/schema";
import { getRazorpay } from "@/lib/razorpay";
import { checkRateLimit } from "@/lib/rate-limit";
async function ownSubscription(userId: string) {
  return db.query.subscriptions.findFirst({ where: eq(subscriptions.userId, userId), orderBy: [desc(subscriptions.createdAt)] });
}
export const cancelSubscriptionAtPeriodEnd = async () => {
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  const rl = await checkRateLimit(`cancel:${userId}`, 10, 60_000); if (!rl.success) throw new Error("Too many requests.");
  const sub = await ownSubscription(userId); if (!sub) throw new Error("No active subscription.");
  await getRazorpay().subscriptions.cancel(sub.razorpaySubscriptionId, true);
  await db.update(subscriptions).set({ cancelAtPeriodEnd: true, updatedAt: new Date() }).where(eq(subscriptions.id, sub.id));
  revalidatePath("/billing"); revalidatePath("/shop");
};
export const resumeSubscription = async () => {
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  const sub = await ownSubscription(userId); if (!sub) throw new Error("No subscription.");
  // Cancelling scheduled cancellation via Razorpay update (schedule_change_at now, same plan).
  await getRazorpay().subscriptions.cancelScheduledChanges(sub.razorpaySubscriptionId);
  await db.update(subscriptions).set({ cancelAtPeriodEnd: false, updatedAt: new Date() }).where(eq(subscriptions.id, sub.id));
  revalidatePath("/billing");
};
