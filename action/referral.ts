"use server";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { referrals, userProgress } from "@/db/schema";
import { parseActionInput } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
const schema = z.object({ code: z.string().trim().min(3).max(40) });
function plusDays(d: Date | null, days: number): Date { const base = d && d.getTime() > Date.now() ? d : new Date(); return new Date(base.getTime() + days*86_400_000); }
/** Referral: both users get 7 Pro days. Referrer found by referralCode. */
export const claimReferral = async (input: unknown) => {
  const { code } = parseActionInput(schema, input);
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  const rl = await checkRateLimit(`referral:${userId}`, 10, 60_000); if (!rl.success) throw new Error("Too many requests.");
  const referrer = await db.query.userProgress.findFirst({ where: eq(userProgress.referralCode, code) });
  if (!referrer || referrer.userId === userId) throw new Error("Invalid referral code.");
  const inserted = await db.insert(referrals).values({ referrerId: referrer.userId, referredId: userId, rewardDays: 7 }).onConflictDoNothing().returning({ id: referrals.id });
  if (!inserted.length) throw new Error("Referral already claimed.");
  await db.update(userProgress).set({ proUntil: plusDays(referrer.proUntil, 7) }).where(eq(userProgress.userId, referrer.userId));
  const me = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, userId) });
  await db.update(userProgress).set({ proUntil: plusDays(me?.proUntil ?? null, 7), gems: sql`${userProgress.gems} + 50` }).where(eq(userProgress.userId, userId));
  revalidatePath("/account"); revalidatePath("/learn");
  return { ok: true as const, rewardDays: 7 };
};
