"use server";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { mistakeReports } from "@/db/schema";
import { parseActionInput, positiveInt } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
const schema = z.object({ challengeId: positiveInt.optional(), courseId: positiveInt.optional(), message: z.string().trim().min(3).max(1000) });
export const createReport = async (input: unknown) => {
  const data = parseActionInput(schema, input);
  const { userId } = await auth(); if (!userId) throw new Error("Unauthorized.");
  const rl = await checkRateLimit(`report:${userId}`, 20, 60_000); if (!rl.success) throw new Error("Too many requests.");
  await db.insert(mistakeReports).values({ userId, challengeId: data.challengeId ?? null, courseId: data.courseId ?? null, message: data.message });
  return { ok: true as const };
};
