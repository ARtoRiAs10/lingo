import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getIsAdmin } from "@/lib/admin";
import { getRazorpay } from "@/lib/razorpay";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
const schema = z.object({ paymentId: z.string().min(1), amountPaise: z.number().int().positive().optional(), reason: z.string().max(500).optional() });
/** Admin-only refund. Uses Razorpay payments.refund (amount in paise, optional). */
export async function POST(req: NextRequest) {
  if (!(await getIsAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rl = await checkRateLimit("rzp-refund", 20, 60_000); if (!rl.success) return rateLimitExceeded(rl);
  const parsed = schema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  try {
    const refund = await getRazorpay().payments.refund(parsed.data.paymentId, { ...(parsed.data.amountPaise?{amount: parsed.data.amountPaise}:{}), notes: { reason: parsed.data.reason ?? "admin refund" } });
    return NextResponse.json({ refundId: refund.id, status: refund.status });
  } catch (err) { logger.error({ err: err instanceof Error? err.message:"unknown" }, "razorpay refund failed"); return NextResponse.json({ error: "Refund failed" }, { status: 502 }); }
}
