import { auth } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SHOP_ITEMS } from "@/config/plans";
import { getRazorpay } from "@/lib/razorpay";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
const schema = z.object({ itemKey: z.enum(["hearts_refill","streak_freeze","gems_100","gems_500"]) });
export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rl = await checkRateLimit(`rzp-order:${userId}`, 10, 60_000); if (!rl.success) return rateLimitExceeded(rl);
  const parsed = schema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid itemKey" }, { status: 400 });
  const item = SHOP_ITEMS[parsed.data.itemKey];
  try {
    const order = await getRazorpay().orders.create({ amount: item.amountPaise, currency: item.currency, receipt: `${item.key}_${userId.slice(-8)}_${Date.now()}`, notes: { userId, itemKey: item.key } });
    return NextResponse.json({ orderId: order.id, amountPaise: item.amountPaise, currency: item.currency, itemKey: item.key, keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "" });
  } catch (err) { logger.error({ err: err instanceof Error? err.message:"unknown" }, "razorpay order create failed"); return NextResponse.json({ error: "Could not create order" }, { status: 502 }); }
}
