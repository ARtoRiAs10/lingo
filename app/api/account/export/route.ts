import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import db from "@/db/drizzle";
import { challengeProgress, payments, subscriptions, userProgress } from "@/db/schema";
export async function GET() {
  const { userId } = await auth(); if (!userId) return NextResponse.json({error:"Unauthorized"},{status:401});
  const [profile, progress, pays, subs] = await Promise.all([
    db.query.userProgress.findFirst({ where: eq(userProgress.userId, userId) }),
    db.query.challengeProgress.findMany({ where: eq(challengeProgress.userId, userId), limit: 10000 }),
    db.query.payments.findMany({ where: eq(payments.userId, userId) }),
    db.query.subscriptions.findMany({ where: eq(subscriptions.userId, userId) }),
  ]);
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), profile, challengeProgress: progress, payments: pays, subscriptions: subs }, null, 2);
  return new NextResponse(body, { headers: { "Content-Type": "application/json", "Content-Disposition": "attachment; filename=\"lingo-export.json\"" } });
}
