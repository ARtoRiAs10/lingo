import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import db from "@/db/drizzle";
import { userProgress } from "@/db/schema";
import { leagueAfterWeek, type LeagueTier } from "@/lib/progression";
import { logger } from "@/lib/logger";
function secretOk(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET ?? ""; if (!expected) return false;
  const got = req.headers.get("authorization")?.replace("Bearer ","") ?? req.headers.get("x-cron-secret") ?? "";
  const a = Buffer.from(got); const b = Buffer.from(expected); return a.length===b.length && timingSafeEqual(a,b);
}
/** Vercel Cron (weekly): promotion/demotion by weekly XP rank, then reset weeklyXp. */
export async function GET(req: NextRequest) {
  if (!secretOk(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.query.userProgress.findMany({ orderBy: [desc(userProgress.weeklyXp)], columns: { userId:true, weeklyXp:true, leagueTier:true } });
  let promoted = 0, demoted = 0;
  for (let i=0;i<rows.length;i++) {
    const r = rows[i]; const tier = leagueAfterWeek((r.leagueTier ?? "bronze") as LeagueTier, r.weeklyXp, i+1);
    if (tier !== r.leagueTier) { tier > (r.leagueTier as string) ? promoted++ : demoted++; }
    await db.update(userProgress).set({ leagueTier: tier, weeklyXp: 0 }).where(eq(userProgress.userId, r.userId));
  }
  logger.info({ users: rows.length, promoted, demoted }, "weekly league reset done");
  return NextResponse.json({ users: rows.length, promoted, demoted });
}
