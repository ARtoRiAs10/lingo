import { auth } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { verifyOrderSignature, verifySubscriptionSignature } from "@/lib/razorpay-signature";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";
const schema = z.object({
  razorpay_payment_id: z.string().min(1),
  razorpay_subscription_id: z.string().optional(),
  razorpay_order_id: z.string().optional(),
  razorpay_signature: z.string().min(1),
});
/** Verifies the Checkout callback signature. Does NOT grant entitlement —
 *  the webhook (/api/razorpay/webhook) is the source of truth. */
export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rl = await checkRateLimit(`rzp-verify:${userId}`, 30, 60_000); if (!rl.success) return rateLimitExceeded(rl);
  const parsed = schema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
  const { razorpay_payment_id, razorpay_subscription_id, razorpay_order_id, razorpay_signature } = parsed.data;
  const ok = razorpay_subscription_id
    ? verifySubscriptionSignature(razorpay_payment_id, razorpay_subscription_id, razorpay_signature, secret)
    : razorpay_order_id ? verifyOrderSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature, secret) : false;
  if (!ok) return NextResponse.json({ verified: false }, { status: 400 });
  return NextResponse.json({ verified: true, note: "Entitlement is granted by the Razorpay webhook, not this callback." });
}
