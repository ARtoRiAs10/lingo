/** Resend email via HTTP API (no SDK needed). No-ops without RESEND_API_KEY. */
import { logger } from "@/lib/logger";
async function send(to: string | undefined, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY; const from = process.env.RESEND_FROM_EMAIL ?? "Lingo <hello@lingo.example>";
  if (!key || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], subject, text }) });
    if (!res.ok) logger.error({ status: res.status }, "resend send failed");
    return res.ok;
  } catch (err) { logger.error({ err: err instanceof Error? err.message:"unknown" }, "resend send failed"); return false; }
}
export const sendWelcomeEmail = (to?: string, name?: string) => send(to, "Welcome to Lingo", `Hi ${name ?? "there"}, welcome! Start your first lesson today to keep your streak alive.`);
export const sendPaymentReceiptEmail = (to?: string, amountPaise?: number) => send(to, "Your Lingo payment receipt", `Thanks! We received your payment of ₹${((amountPaise ?? 0)/100).toFixed(2)}. A detailed receipt is available under Billing.`);
export const sendPaymentFailedEmail = (to?: string) => send(to, "Lingo payment failed", "We could not process your Pro payment. Please update your payment method under Billing to keep unlimited hearts.");
export const sendStreakAtRiskEmail = (to?: string, streak?: number) => send(to, "Your Lingo streak is at risk", `You have a ${streak ?? 0}-day streak — complete a lesson today to protect it, or use a streak freeze from the Shop.`);
