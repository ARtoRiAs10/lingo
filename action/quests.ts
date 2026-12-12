"use server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { questProgress, userProgress } from "@/db/schema";
import { parseActionInput } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { dayKeyInTimezone } from "@/lib/progression";
export const QUEST_REWARDS: Record<string,{ xp:number; gems:number; label:string }> = {
  earn_20_xp: { xp: 20, gems: 10, label: "Earn 20 XP" }, earn_50_xp: { xp: 50, gems: 25, label: "Earn 50 XP" },
  earn_100_xp: { xp: 100, gems: 50, label: "Earn 100 XP" }, first_challenge: { xp: 10, gems: 5, label: "Complete 1 challenge" },
};
const schema = z.object({ questKey: z.enum(["earn_20_xp","earn_50_xp","earn_100_xp","first_challenge"]) });
export const claimQuest = async (input: unknown) => {
  const { questKey } = parseActionInput(schema, input);
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  const rl = await checkRateLimit(`quest:${userId}`, 30, 60_000); if (!rl.success) throw new Error("Too many requests.");
  const prog = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, userId) });
  if (!prog) throw new Error("User progress not found.");
  const reward = QUEST_REWARDS[questKey];
  const periodStart = dayKeyInTimezone(new Date(), prog.timezone || "UTC");
  const existing = await db.query.questProgress.findFirst({ where: and(eq(questProgress.userId,userId), eq(questProgress.questKey,questKey), eq(questProgress.periodStart,periodStart)) });
  if (existing?.claimedAt) throw new Error("Reward already claimed for today.");
  if (prog.points < reward.xp && questKey !== "first_challenge") throw new Error("Quest not completed yet.");
  if (existing) await db.update(questProgress).set({ completed: true, claimedAt: new Date(), progress: reward.xp }).where(eq(questProgress.id, existing.id));
  else await db.insert(questProgress).values({ userId, questKey, periodStart, progress: reward.xp, completed: true, claimedAt: new Date() });
  await db.update(userProgress).set({ gems: sql`${userProgress.gems} + ${reward.gems}` }).where(eq(userProgress.userId, userId));
  revalidatePath("/quests"); revalidatePath("/learn");
  return { ok: true as const, gems: reward.gems };
};
