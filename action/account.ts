"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth, clerkClient } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { challengeProgress, follows, payments, subscriptions, userProgress } from "@/db/schema";
import { parseActionInput } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
const schema = z.object({ confirm: z.literal("DELETE") });
/** Account deletion: cancel Razorpay subscription, delete app data, delete Clerk user. Irreversible. */
export const deleteAccount = async (input: unknown) => {
  parseActionInput(schema, input);
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  const rl = await checkRateLimit(`delete:${userId}`, 5, 60_000); if (!rl.success) throw new Error("Too many requests.");
  const sub = await db.query.subscriptions.findFirst({ where: eq(subscriptions.userId, userId) });
  if (sub) {
    try {
      const { getRazorpay } = await import("@/lib/razorpay");
      await getRazorpay().subscriptions.cancel(sub.razorpaySubscriptionId, true);
    } catch { /* best-effort: still delete local data + Clerk user below */ }
  }
  await db.delete(challengeProgress).where(eq(challengeProgress.userId, userId));
  await db.delete(payments).where(eq(payments.userId, userId));
  await db.delete(subscriptions).where(eq(subscriptions.userId, userId));
  await db.delete(follows).where(eq(follows.followerId, userId));
  await db.delete(userProgress).where(eq(userProgress.userId, userId));
  const client = await clerkClient();
  await client.users.deleteUser(userId);
  return { ok: true as const };
};
