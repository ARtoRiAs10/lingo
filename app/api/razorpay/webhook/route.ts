import { eq, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import db from "@/db/drizzle";
import { invoices, payments, subscriptions, userProgress, webhookEvents } from "@/db/schema";
import { verifyWebhookSignature } from "@/lib/razorpay-signature";
import { isHandledEvent, mapRazorpayEvent } from "@/lib/razorpay-events";
import { checkRateLimit } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { MAX_HEARTS } from "@/constants";
import { sendPaymentFailedEmail, sendPaymentReceiptEmail } from "@/lib/email";

/** Razorpay webhook — source of truth for entitlements.
 *  Raw-body HMAC verification, idempotent via webhook_events, returns 200
 *  quickly after safe processing. Never log signatures/secrets/card data. */
export async function POST(req: NextRequest) {
  const rawBody = await req.text(); // RAW body required for signature check
  const signature = req.headers.get("x-razorpay-signature");
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  if (!verifyWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  const rl = await checkRateLimit("rzp-webhook", 600, 60_000);
  if (!rl.success) return new NextResponse(null, { status: 200 }); // never make Razorpay retry-storm; deployment-level WAF should limit
  let payload: unknown;
  try { payload = JSON.parse(rawBody); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const eventType = (payload as { event?: string })?.event ?? "";
  const eventId = req.headers.get("x-razorpay-event-id") ?? `${signature}:${eventType}:${Date.now()}`;
  // Idempotency: first writer wins; duplicates are acknowledged and ignored.
  const inserted = await db.insert(webhookEvents).values({ eventId, eventType, payload: payload as object })
    .onConflictDoNothing({ target: webhookEvents.eventId }).returning({ id: webhookEvents.id });
  if (inserted.length === 0) return NextResponse.json({ received: true, duplicate: true });
  try {
    if (isHandledEvent(eventType)) {
      const action = mapRazorpayEvent(eventType, payload);
      if (action.kind === "upsertSubscription" && action.subscriptionId) {
        const periodEnd = action.currentPeriodEnd ? new Date(action.currentPeriodEnd) : null;
        await db.insert(subscriptions).values({ userId: action.userId ?? "unknown", razorpaySubscriptionId: action.subscriptionId, planKey: action.planKey ?? "pro_monthly", status: action.status, currentPeriodEnd: periodEnd, cancelAtPeriodEnd: action.cancelAtPeriodEnd })
          .onConflictDoUpdate({ target: subscriptions.razorpaySubscriptionId, set: { status: action.status, currentPeriodEnd: periodEnd, cancelAtPeriodEnd: action.cancelAtPeriodEnd, planKey: action.planKey ?? undefined, userId: action.userId ?? undefined, updatedAt: new Date() } });
      } else if (action.kind === "recordPayment" && action.paymentId) {
        await db.insert(payments).values({ userId: action.userId ?? "unknown", razorpayPaymentId: action.paymentId, razorpayOrderId: action.orderId, amount: action.amountPaise, currency: action.currency, status: action.status, method: action.method, type: action.subscriptionId ? "subscription" : "order", planKey: action.planKey, itemKey: action.itemKey })
          .onConflictDoUpdate({ target: payments.razorpayPaymentId, set: { status: action.status, method: action.method } });
        if (action.status === "captured") { void sendPaymentReceiptEmail(action.email ?? undefined, action.amountPaise); }
        if (action.status === "failed") { void sendPaymentFailedEmail(action.email ?? undefined); }
        if (action.status === "captured") {
          await db.insert(invoices).values({ userId: action.userId ?? "unknown", razorpayPaymentId: action.paymentId, amount: action.amountPaise, currency: action.currency, status: "issued" }).onConflictDoNothing();
        }
      } else if (action.kind === "grantOrderItem" && action.userId) {
        await db.insert(payments).values({ userId: action.userId, razorpayPaymentId: action.paymentId || null, razorpayOrderId: action.orderId, amount: action.amountPaise, currency: "INR", status: "captured", type: "order", itemKey: action.itemKey }).onConflictDoNothing();
        // Grant the purchased item server-side (idempotent by payment row above where possible).
        if (action.itemKey === "hearts_refill") await db.update(userProgress).set({ hearts: MAX_HEARTS, heartsUpdatedAt: new Date() }).where(eq(userProgress.userId, action.userId));
        else if (action.itemKey === "streak_freeze") await db.update(userProgress).set({ streakFreezes: sql`${userProgress.streakFreezes} + 1` }).where(eq(userProgress.userId, action.userId));
        else if (action.itemKey === "gems_100") await db.update(userProgress).set({ gems: sql`${userProgress.gems} + 100` }).where(eq(userProgress.userId, action.userId));
        else if (action.itemKey === "gems_500") await db.update(userProgress).set({ gems: sql`${userProgress.gems} + 500` }).where(eq(userProgress.userId, action.userId));
      } else if (action.kind === "markRefunded" && action.paymentId) {
        await db.update(payments).set({ status: "refunded" }).where(eq(payments.razorpayPaymentId, action.paymentId));
      }
    }
    logger.info({ eventType }, "razorpay webhook processed");
  } catch (err) {
    logger.error({ err: err instanceof Error? err.message:"unknown", eventType }, "razorpay webhook processing failed");
    // Return 200 to avoid endless retries for poison events; failure is logged & event row retained for replay.
  }
  return NextResponse.json({ received: true });
}
