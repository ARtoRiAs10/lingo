/** Pure mapping from Razorpay webhook payloads to local state transitions.
 *  Kept DB-free so it is unit-testable with fixture payloads. */
export const HANDLED_EVENTS = ["payment.captured","payment.failed","order.paid","subscription.authenticated","subscription.activated","subscription.charged","subscription.pending","subscription.halted","subscription.cancelled","subscription.completed","subscription.paused","subscription.resumed","refund.processed"] as const;
export type RazorpayEventType = (typeof HANDLED_EVENTS)[number];
export type WebhookAction =
  | { kind: "upsertSubscription"; subscriptionId: string; status: string; planKey: string | null; userId: string | null; currentPeriodEnd: string | null; cancelAtPeriodEnd: boolean }
  | { kind: "recordPayment"; paymentId: string; orderId: string | null; subscriptionId: string | null; amountPaise: number; currency: string; status: string; method: string | null; email: string | null; userId: string | null; planKey: string | null; itemKey: string | null }
  | { kind: "grantOrderItem"; userId: string | null; itemKey: string | null; paymentId: string; orderId: string | null; amountPaise: number }
  | { kind: "markRefunded"; paymentId: string | null; amountPaise: number }
  | { kind: "ignore" };
type Rec = Record<string, unknown>;
function rec(v: unknown): Rec { return v && typeof v === "object" ? (v as Rec) : {}; }
function str(v: unknown): string | null { return typeof v === "string" && v ? v : null; }
function num(v: unknown): number { return typeof v === "number" ? v : 0; }
export function mapRazorpayEvent(eventType: string, payload: unknown): WebhookAction {
  const root = rec(payload); const p = rec(root.payload);
  const payment = rec(rec(p.payment).entity ?? p.payment); const order = rec(rec(p.order).entity);
  const sub = rec(rec(p.subscription).entity ?? p.subscription);
  const refund = rec(rec(p.refund).entity ?? p.refund);
  const notes = rec(sub.notes ?? payment.notes ?? order.notes);
  const userId = str(notes.userId); const planKey = str(notes.planKey); const itemKey = str(notes.itemKey);
  const periodEnd = typeof sub.current_end === "number" ? new Date(sub.current_end*1000).toISOString() : (typeof sub.currentPeriodEnd === "string" ? sub.currentPeriodEnd : null);
  if (eventType.startsWith("subscription.")) {
    const status = str(sub.status) ?? eventType.replace("subscription.","");
    return { kind:"upsertSubscription", subscriptionId: str(sub.id) ?? "", status, planKey, userId, currentPeriodEnd: periodEnd, cancelAtPeriodEnd: status==="cancelled" ? false : Boolean(sub.cancel_at_cycle_end) };
  }
  if (eventType === "order.paid") {
    return { kind:"grantOrderItem", userId, itemKey, paymentId: str(payment.id) ?? "", orderId: str(order.id) ?? str(payment.order_id), amountPaise: num(order.amount ?? payment.amount) };
  }
  if (eventType === "payment.captured" || eventType === "payment.failed") {
    return { kind:"recordPayment", paymentId: str(payment.id) ?? "", orderId: str(payment.order_id), subscriptionId: str(payment.subscription_id), amountPaise: num(payment.amount), currency: str(payment.currency) ?? "INR", status: eventType==="payment.captured" ? "captured" : "failed", method: str(payment.method), email: str(payment.email), userId, planKey, itemKey };
  }
  if (eventType === "refund.processed") {
    return { kind:"markRefunded", paymentId: str(refund.payment_id) ?? str(payment.id), amountPaise: num(refund.amount ?? payment.amount) };
  }
  return { kind:"ignore" };
}
export function isHandledEvent(t: string): t is RazorpayEventType { return (HANDLED_EVENTS as readonly string[]).includes(t); }
