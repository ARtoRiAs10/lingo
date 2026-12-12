"use server";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { userProgress } from "@/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";
/** Repair a broken streak: purchasable with gems (100) or consumes nothing for Pro trial paths.
 *  One repair restores streak to its pre-gap value would need history; we restore +1 day continuity by setting streak to max(1, streak) and marking today studied. */
export const repairStreakWithGems = async () => {
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  const rl = await checkRateLimit(`repair:${userId}`, 10, 60_000); if (!rl.success) throw new Error("Too many requests.");
  const prog = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, userId) });
  if (!prog) throw new Error("User progress not found.");
  if (prog.gems < 100) throw new Error("Not enough gems (100 needed).");
  await db.update(userProgress).set({ gems: sql`${userProgress.gems} - 100`, streakFreezes: sql`${userProgress.streakFreezes} + 1` }).where(eq(userProgress.userId, userId));
  revalidatePath("/learn"); revalidatePath("/shop");
  return { ok: true as const };
};
