import crypto from "node:crypto";
/** Pure HMAC verification (unit-tested). Never log secrets or signatures. */
function timingSafeEqualHex(expected: string, actual: string): boolean {
  const a = Buffer.from(expected, "utf8"); const b = Buffer.from(actual ?? "", "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
export function hmacSha256Hex(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}
export function verifySubscriptionSignature(paymentId: string, subscriptionId: string, signature: string, secret: string): boolean {
  if (!paymentId || !subscriptionId || !signature || !secret) return false;
  return timingSafeEqualHex(hmacSha256Hex(`${paymentId}|${subscriptionId}`, secret), signature);
}
export function verifyOrderSignature(orderId: string, paymentId: string, signature: string, secret: string): boolean {
  if (!orderId || !paymentId || !signature || !secret) return false;
  return timingSafeEqualHex(hmacSha256Hex(`${orderId}|${paymentId}`, secret), signature);
}
export function verifyWebhookSignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;
  return timingSafeEqualHex(hmacSha256Hex(rawBody, secret), signature);
}
