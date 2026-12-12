"use server";
import { and, eq, gt, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { z } from "zod";
import db from "@/db/drizzle";
import { getCourseById, getUserProgress, getUserSubscription } from "@/db/queries";
import { challengeProgress, challenges, userProgress } from "@/db/schema";
import { MAX_HEARTS, POINTS_TO_REFILL } from "@/constants";
import { parseActionInput, positiveInt } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { regeneratedHearts, dayKeyInTimezone, previousDayKey, nextStreak } from "@/lib/progression";
import { hasActiveSubscription } from "@/lib/entitlements";
import { sendWelcomeEmail } from "@/lib/email";

async function rateGuard(userId: string, action: string) {
  const r = await checkRateLimit(`action:${action}:${userId}`, 60, 60_000);
  if (!r.success) throw new Error("Too many requests. Please slow down.");
}
function effectiveHearts(p: NonNullable<Awaited<ReturnType<typeof getUserProgress>>>): number {
  return regeneratedHearts(p.hearts, MAX_HEARTS, Date.now() - new Date(p.heartsUpdatedAt).getTime());
}

export const upsertUserProgress = async (courseIdInput: unknown) => {
  const courseId = parseActionInput(positiveInt, courseIdInput);
  const { userId } = await auth(); const user = await currentUser();
  if (!userId || !user) throw new Error("Unauthorized");
  await rateGuard(userId, "upsertUserProgress");
  const course = await getCourseById(courseId);
  if (!course) throw new Error("Course not found");
  if (!course.units.length || !course.units[0].lessons.length) throw new Error("Course has no lessons");
  const existing = await getUserProgress();
  const values = { activeCourseId: courseId, userName: user.firstName || "User", userImageSrc: user.imageUrl || "/mascot.svg" };
  if (existing) {
    // Scoped to the signed-in user — fixes the unscoped UPDATE audit finding S2.
    await db.update(userProgress).set(values).where(eq(userProgress.userId, userId));
  } else {
    await db.insert(userProgress).values({ userId, ...values, referralCode: userId.slice(-8) });
    void sendWelcomeEmail(user.primaryEmailAddress?.emailAddress, user.firstName ?? undefined);
  }
  revalidatePath("/courses"); revalidatePath("/learn");
  redirect("/learn");
};

export const reduceHearts = async (challengeIdInput: unknown) => {
  const challengeId = parseActionInput(positiveInt, challengeIdInput);
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  await rateGuard(userId, "reduceHearts");
  const current = await getUserProgress();
  if (!current) throw new Error("User progress not found.");
  const challenge = await db.query.challenges.findFirst({ where: eq(challenges.id, challengeId) });
  if (!challenge) throw new Error("Challenge not found.");
  const existing = await db.query.challengeProgress.findFirst({ where: and(eq(challengeProgress.userId,userId), eq(challengeProgress.challengeId,challengeId)) });
  if (existing) return { error: "practice" };
  if (await hasActiveSubscription(userId)) return { error: "subscription" };
  const hearts = effectiveHearts(current);
  if (hearts === 0) return { error: "hearts" };
  // persist regenerated hearts before decrementing (1 heart / 4h for free users)
  if (hearts > current.hearts) await db.update(userProgress).set({ hearts, heartsUpdatedAt: new Date() }).where(eq(userProgress.userId, userId));
  // Atomic conditional decrement: only succeeds while hearts remain (no read-modify-write race).
  await db.update(userProgress)
    .set({ hearts: sql`${userProgress.hearts} - 1`, heartsUpdatedAt: new Date() })
    .where(and(eq(userProgress.userId, userId), gt(userProgress.hearts, 0)));
  revalidatePath("/shop"); revalidatePath("/learn"); revalidatePath("/quests"); revalidatePath("/leaderboard"); revalidatePath(`/lesson/${challenge.lessonId}`);
};

export const refillHearts = async () => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  await rateGuard(userId, "refillHearts");
  const current = await getUserProgress();
  if (!current) throw new Error("User progress not found.");
  if (current.hearts === MAX_HEARTS) throw new Error("Hearts are already full.");
  if (current.points < POINTS_TO_REFILL) throw new Error("Not enough points.");
  await db.update(userProgress)
    .set({ hearts: MAX_HEARTS, points: sql`${userProgress.points} - ${POINTS_TO_REFILL}`, heartsUpdatedAt: new Date() })
    .where(and(eq(userProgress.userId, userId), gt(userProgress.points, POINTS_TO_REFILL - 1)));
  revalidatePath("/shop"); revalidatePath("/learn"); revalidatePath("/quests"); revalidatePath("/leaderboard");
};

export const updateStudySettings = async (input: unknown) => {
  const data = parseActionInput(z.object({ dailyGoalMinutes: z.union([z.literal(5),z.literal(10),z.literal(20)]), timezone: z.string().max(60).optional(), avatarSrc: z.string().max(500).optional() }), input);
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  await rateGuard(userId, "updateStudySettings");
  await db.update(userProgress).set({ dailyGoalMinutes: data.dailyGoalMinutes, ...(data.timezone?{timezone:data.timezone}:{}), ...(data.avatarSrc?{avatarSrc:data.avatarSrc}:{}) }).where(eq(userProgress.userId,userId));
  revalidatePath("/learn");
};
