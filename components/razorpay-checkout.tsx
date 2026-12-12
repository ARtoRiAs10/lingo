"use client";
import Script from "next/script";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id?: string; razorpay_subscription_id?: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;
declare global { interface Window { Razorpay?: RazorpayConstructor } }
async function postVerify(payload: RazorpayResponse) {
  await fetch("/api/razorpay/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
}
export function RazorpayCheckoutButton({ mode, planKey, itemKey, label, disabled }: { mode: "subscription" | "order"; planKey?: "pro_monthly" | "pro_yearly"; itemKey?: string; label: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      const endpoint = mode === "subscription" ? "/api/razorpay/subscription" : "/api/razorpay/order";
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mode === "subscription" ? { planKey } : { itemKey }) });
      const data = (await res.json()) as { subscriptionId?: string; orderId?: string; keyId?: string; error?: string };
      if (!res.ok || !data.keyId) throw new Error(data.error ?? "Checkout unavailable");
      const RazorpayCtor = window.Razorpay;
      if (!RazorpayCtor) throw new Error("Razorpay checkout.js not loaded yet — please retry.");
      const rzp = new RazorpayCtor({
        key: data.keyId,
        ...(data.subscriptionId ? { subscription_id: data.subscriptionId } : { order_id: data.orderId }),
        name: "Lingo", description: mode === "subscription" ? "Lingo Pro" : "Lingo shop item",
        theme: { color: "#58cc02" },
        prefills: {},
        handler: async (response: RazorpayResponse) => {
          await postVerify(response);
          track("payment_success", { mode, planKey: planKey ?? null, itemKey: itemKey ?? null });
          toast.success("Payment received. Pro activates as soon as Razorpay confirms via webhook.");
        },
      });
      track("checkout_started", { mode, planKey: planKey ?? null, itemKey: itemKey ?? null });
      rzp.open();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Checkout failed"); }
    finally { setBusy(false); }
  };
  return (<>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
    <Button onClick={start} disabled={disabled || busy} aria-busy={busy}>{busy ? "Opening checkout…" : label}</Button>
  </>);
}
