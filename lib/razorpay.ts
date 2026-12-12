import Razorpay from "razorpay";
let client: InstanceType<typeof Razorpay> | null = null;
export function getRazorpay(): InstanceType<typeof Razorpay> {
  const key_id = process.env.RAZORPAY_KEY_ID ?? process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new Error("Razorpay keys not configured (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET). See docs/PAYMENTS.md.");
  client ??= new Razorpay({ key_id, key_secret });
  return client;
}
export function razorpayKeyId(): string { return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? ""; }
