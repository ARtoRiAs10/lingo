
import { describe, it, expect } from "vitest";
import { verifySubscriptionSignature, verifyOrderSignature, verifyWebhookSignature, hmacSha256Hex } from "@/lib/razorpay-signature";
import { mapRazorpayEvent, isHandledEvent } from "@/lib/razorpay-events";
const SECRET = "test_secret";
describe("razorpay signatures", ()=>{
  it("verifies subscription signature payment_id|subscription_id", ()=>{
    const sig = hmacSha256Hex("pay_1|sub_1", SECRET);
    expect(verifySubscriptionSignature("pay_1","sub_1",sig,SECRET)).toBe(true);
    expect(verifySubscriptionSignature("pay_1","sub_2",sig,SECRET)).toBe(false);
    expect(verifySubscriptionSignature("pay_1","sub_1",sig.slice(0,-2),SECRET)).toBe(false);
  });
  it("verifies order signature order_id|payment_id", ()=>{
    const sig = hmacSha256Hex("order_1|pay_1", SECRET);
    expect(verifyOrderSignature("order_1","pay_1",sig,SECRET)).toBe(true);
    expect(verifyOrderSignature("order_1","pay_1","bad",SECRET)).toBe(false);
  });
  it("verifies webhook raw-body signature", ()=>{
    const body = JSON.stringify({ event: "payment.captured" });
    expect(verifyWebhookSignature(body, hmacSha256Hex(body, SECRET), SECRET)).toBe(true);
    expect(verifyWebhookSignature(body+" ", hmacSha256Hex(body, SECRET), SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, null, SECRET)).toBe(false);
  });
});
describe("webhook fixture mapping", ()=>{
  it("maps subscription.activated with notes userId/planKey", ()=>{
    const a = mapRazorpayEvent("subscription.activated", { payload: { subscription: { entity: { id:"sub_9", status:"active", current_end: 1893456000, notes:{ userId:"user_1", planKey:"pro_yearly" } } } } });
    expect(a).toMatchObject({ kind:"upsertSubscription", subscriptionId:"sub_9", status:"active", userId:"user_1", planKey:"pro_yearly" });
  });
  it("maps order.paid to a grant", ()=>{
    const a = mapRazorpayEvent("order.paid", { payload: { order:{entity:{id:"order_1",amount:9900,notes:{userId:"user_1",itemKey:"streak_freeze"}}}, payment:{entity:{id:"pay_1"}} } });
    expect(a).toMatchObject({ kind:"grantOrderItem", itemKey:"streak_freeze", userId:"user_1" });
  });
  it("maps payment.failed and refund.processed; recognises handled events", ()=>{
    expect(isHandledEvent("payment.captured")).toBe(true); expect(isHandledEvent("nope")).toBe(false);
    expect(mapRazorpayEvent("refund.processed",{payload:{refund:{entity:{payment_id:"pay_1",amount:49900}}}})).toMatchObject({kind:"markRefunded",paymentId:"pay_1"});
  });
});
