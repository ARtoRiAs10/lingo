"use server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { getUserProgress } from "@/db/queries";
import { challengeOptions, challengeProgress, challenges, userProgress } from "@/db/schema";
import { MAX_HEARTS } from "@/constants";
import { parseActionInput, positiveInt } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { hasActiveSubscription } from "@/lib/entitlements";
import { dayKeyInTimezone, previousDayKey, nextStreak, sm2, XP_PER_CHALLENGE, unlockedAchievements } from "@/lib/progression";

const inputSchema = z.object({ challengeId: positiveInt, challengeOptionId: positiveInt.optional() });

export const upsertChallengeProgress = async (challengeIdInput: unknown, challengeOptionIdInput?: unknown) => {
  const { challengeId, challengeOptionId } = parseActionInput(inputSchema, { challengeId: challengeIdInput, challengeOptionId: challengeOptionIdInput });
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  const r = await checkRateLimit(`action:challenge:${userId}`, 120, 60_000);
  if (!r.success) throw new Error("Too many requests. Please slow down.");
  const current = await getUserProgress();
  if (!current) throw new Error("User progress not found.");
  const challenge = await db.query.challenges.findFirst({ where: eq(challenges.id, challengeId) });
  if (!challenge) throw new Error("Challenge not found.");
  // Verify the submitted answer server-side — the client is never trusted (audit S4).
  if (challenge.type !== "TYPE" && typeof challengeOptionId === "number") {
    const opt = await db.query.challengeOptions.findFirst({ where: and(eq(challengeOptions.id, challengeOptionId), eq(challengeOptions.challengeId, challengeId)) });
    if (!opt) throw new Error("Invalid option.");
    if (!opt.correct) return { error: "incorrect" as const };
  }
  const isPro = await hasActiveSubscription(userId);
  const existing = await db.query.challengeProgress.findFirst({ where: and(eq(challengeProgress.userId,userId), eq(challengeProgress.challengeId,challengeId)) });
  const isPractice = !!existing;
  if (current.hearts === 0 && !isPractice && !isPro) return { error: "hearts" as const };
  // Practice farming guard: practice XP only once per challenge per day.
  const practicedToday = isPractice && existing.createdAt && dayKeyInTimezone(existing.createdAt, current.timezone) === dayKeyInTimezone(new Date(), current.timezone);
  const awardXp = isPractice ? (practicedToday ? 0 : XP_PER_CHALLENGE) : XP_PER_CHALLENGE;
  const tz = current.timezone || "UTC";
  const today = dayKeyInTimezone(new Date(), tz);
  const streakResult = nextStreak(current.streak, current.lastStudyDate, today, previousDayKey(today));
  let streak = streakResult.streak;
  let freezesUsed = 0;
  // Streak freeze: one missed day is covered automatically if the user owns a freeze.
  if (current.lastStudyDate && current.lastStudyDate !== today && current.lastStudyDate !== previousDayKey(today) && current.streak > 0 && current.streakFreezes > 0) { streak = current.streak + 1; freezesUsed = 1; }
  // Atomic increments (single-statement, race-safe) instead of stale read-modify-write.
  if (isPractice) {
    await db.update(challengeProgress).set({ completed: true }).where(eq(challengeProgress.id, existing.id));
    await db.update(userProgress).set({
      hearts: sql`LEAST(${MAX_HEARTS}, ${userProgress.hearts} + 1)`,
      points: sql`${userProgress.points} + ${awardXp}`, weeklyXp: sql`${userProgress.weeklyXp} + ${awardXp}`,
      streak, lastStudyDate: today, heartsUpdatedAt: new Date(), streakFreezes: sql`${userProgress.streakFreezes} - ${freezesUsed}`,
    }).where(eq(userProgress.userId, userId));
  } else {
    await db.insert(challengeProgress).values({ challengeId, userId, completed: true })
      .onConflictDoNothing({ target: [challengeProgress.userId, challengeProgress.challengeId] });
    await db.update(userProgress).set({
      points: sql`${userProgress.points} + ${awardXp}`, weeklyXp: sql`${userProgress.weeklyXp} + ${awardXp}`,
      streak, lastStudyDate: today, streakFreezes: sql`${userProgress.streakFreezes} - ${freezesUsed}`,
    }).where(eq(userProgress.userId, userId));
  }
  // SM-2 spaced-repetition bookkeeping for missed/practised challenges.
  const quality = isPractice ? 4 : 5;
  const { srsProgress } = await import("@/db/schema");
  const prev = await db.query.srsProgress.findFirst({ where: and(eq(srsProgress.userId,userId), eq(srsProgress.challengeId,challengeId)) });
  const next = sm2(prev?.easeFactor ?? 2.5, prev?.intervalDays ?? 0, prev?.repetitions ?? 0, quality);
  const dueAt = new Date(Date.now() + next.dueInDays * 86_400_000);
  await db.insert(srsProgress).values({ userId, challengeId, easeFactor: next.ease, intervalDays: next.interval, repetitions: next.repetitions, dueAt })
    .onConflictDoUpdate({ target:[srsProgress.userId,srsProgress.challengeId], set:{ easeFactor: next.ease, intervalDays: next.interval, repetitions: next.repetitions, dueAt, updatedAt: new Date() } });
  const { userAchievements } = await import("@/db/schema");
  const newly: string[] = [];
  for (const key of unlockedAchievements(current.points + awardXp, streak)) {
    const rows = await db.insert(userAchievements).values({ userId, achievementKey: key }).onConflictDoNothing().returning({ id: userAchievements.id });
    if (rows.length) newly.push(key);
  }
  revalidatePath("/learn"); revalidatePath("/lesson"); revalidatePath("/quests"); revalidatePath("/leaderboard"); revalidatePath(`/lesson/${challenge.lessonId}`);
  return { ok: true as const, awardXp, unlocked: newly, streakChanged: streakResult.changed && streak > current.streak, streak };
};
