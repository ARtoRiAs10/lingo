import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { dayKeyInTimezone } from "@/lib/progression";
import { sendStreakAtRiskEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
function secretOk(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET ?? ""; if (!expected) return false;
  const got = req.headers.get("authorization")?.replace("Bearer ","") ?? req.headers.get("x-cron-secret") ?? "";
  const a = Buffer.from(got); const b = Buffer.from(expected); return a.length===b.length && timingSafeEqual(a,b);
}
/** Vercel Cron (daily): email users whose streak is at risk (studied before, not today). */
export async function GET(req: NextRequest) {
  if (!secretOk(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.query.userProgress.findMany({ columns: { userId:true, streak:true, lastStudyDate:true, timezone:true } });
  let sent = 0;
  const client = await clerkClient().catch(()=>null);
  for (const r of rows) {
    const today = dayKeyInTimezone(new Date(), r.timezone || "UTC");
    if (r.streak > 0 && r.lastStudyDate !== today) {
      try {
        const u = client ? await client.users.getUser(r.userId) : null;
        const email = u?.emailAddresses?.find(e=>e.id===u.primaryEmailAddressId)?.emailAddress ?? u?.emailAddresses[0]?.emailAddress;
        if (await sendStreakAtRiskEmail(email, r.streak)) sent++;
      } catch { /* best-effort reminders */ }
    }
  }
  logger.info({ sent }, "daily streak reminders done");
  return NextResponse.json({ sent });
}
