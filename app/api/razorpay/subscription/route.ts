import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import db from "@/db/drizzle";
import { subscriptions } from "@/db/schema";
import { PLANS, type PlanKey } from "@/config/plans";
import { getRazorpay } from "@/lib/razorpay";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
const schema = z.object({ planKey: z.enum(["pro_monthly","pro_yearly"]) });
export async function POST(req: NextRequest) {
  const { userId } = await auth(); const user = await currentUser();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rl = await checkRateLimit(`rzp-sub:${userId}`, 10, 60_000); if (!rl.success) return rateLimitExceeded(rl);
  const parsed = schema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid planKey" }, { status: 400 });
  const planKey = parsed.data.planKey as PlanKey;
  const planId = process.env[PLANS[planKey].planIdEnv];
  if (!planId) return NextResponse.json({ error: "Subscription plan not configured. Run scripts/razorpay-setup.ts (see docs/PAYMENTS.md)." }, { status: 503 });
  try {
    const sub = await getRazorpay().subscriptions.create({
      plan_id: planId, total_count: 12, quantity: 1,
      notes: { userId, planKey, email: user?.emailAddresses[0]?.emailAddress ?? "" },
    });
    await db.insert(subscriptions).values({ userId, razorpaySubscriptionId: sub.id, planKey, status: String(sub.status ?? "created") })
      .onConflictDoUpdate({ target: subscriptions.razorpaySubscriptionId, set: { userId, planKey, status: String(sub.status ?? "created"), updatedAt: new Date() } });
    return NextResponse.json({ subscriptionId: sub.id, planKey, keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "" });
  } catch (err) { logger.error({ err: err instanceof Error? err.message: "unknown" }, "razorpay subscription create failed"); return NextResponse.json({ error: "Could not create subscription" }, { status: 502 }); }
}
