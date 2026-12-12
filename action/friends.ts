"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { follows, userProgress } from "@/db/schema";
import { parseActionInput } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
const schema = z.object({ targetUserId: z.string().trim().min(1).max(200) });
export const followUser = async (input: unknown) => {
  const { targetUserId } = parseActionInput(schema, input);
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  if (targetUserId === userId) throw new Error("You cannot follow yourself.");
  const rl = await checkRateLimit(`follow:${userId}`, 60, 60_000); if (!rl.success) throw new Error("Too many requests.");
  const target = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, targetUserId) });
  if (!target) throw new Error("User not found.");
  await db.insert(follows).values({ followerId: userId, followingId: targetUserId }).onConflictDoNothing();
  revalidatePath("/friends"); revalidatePath("/leaderboard");
};
export const unfollowUser = async (input: unknown) => {
  const { targetUserId } = parseActionInput(schema, input);
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  await db.delete(follows).where(and(eq(follows.followerId, userId), eq(follows.followingId, targetUserId)));
  revalidatePath("/friends"); revalidatePath("/leaderboard");
};
