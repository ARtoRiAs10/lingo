"use client";
import Script from "next/script";
import { useRef, useState } from "react";
import { m } from "framer-motion";
import { Check, Gem, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { track } from "@/lib/analytics";
type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_signature: string;
};
type RazorpayInstance = { open: () => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

export function RazorpayCheckoutButton({
  mode,
  planKey,
  itemKey,
  label,
  disabled,
  variant,
  className,
}: {
  mode: "subscription" | "order";
  planKey?: "pro_monthly" | "pro_yearly";
  itemKey?: string;
  label: string;
  disabled?: boolean;
  variant?: ButtonProps["variant"];
  className?: string;
}) {
  const [phase, setPhase] = useState<
    "idle" | "opening" | "confirming" | "success" | "timeout" | "error"
  >("idle");
  const [coin, setCoin] = useState(false);
  const polls = useRef(0);
  const pollStatus = async (): Promise<boolean> => {
    for (let i = 0; i < 6; i++) {
      try {
        const r = await fetch("/api/razorpay/status");
        const d = (await r.json()) as { pro?: boolean };
        if (d.pro) return true;
      } catch {
        /* retry */
      }
      polls.current++;
      await new Promise((res) => setTimeout(res, 2000));
    }
    return false;
  };
  const start = async () => {
    setPhase("opening");
    try {
      const res = await fetch(
        mode === "subscription" ? "/api/razorpay/subscription" : "/api/razorpay/order",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mode === "subscription" ? { planKey } : { itemKey }),
        },
      );
      const data = (await res.json()) as {
        subscriptionId?: string;
        orderId?: string;
        keyId?: string;
        error?: string;
      };
      if (!res.ok || !data.keyId) throw new Error(data.error ?? "Checkout unavailable");
      const Ctor = window.Razorpay;
      if (!Ctor) throw new Error("Razorpay checkout is still loading — please retry in a moment.");
      const rzp = new Ctor({
        key: data.keyId,
        ...(data.subscriptionId
          ? { subscription_id: data.subscriptionId }
          : { order_id: data.orderId }),
        name: "Lingo",
        description: mode === "subscription" ? "Lingo Pro" : "Lingo shop item",
        theme: { color: "#1a7f37" },
        handler: async (response: RazorpayResponse) => {
          setPhase("confirming");
          await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          }).catch(() => undefined);
          track("payment_success", { mode, planKey: planKey ?? null, itemKey: itemKey ?? null });
          const pro = mode === "subscription" ? await pollStatus() : true;
          setCoin(true);
          if (pro) {
            setPhase("success");
            void import("canvas-confetti")
              .then((m) => m.default({ particleCount: 90, spread: 70, origin: { y: 0.65 } }))
              .catch(() => undefined);
          } else setPhase("timeout");
        },
      });
      track("checkout_started", { mode, planKey: planKey ?? null, itemKey: itemKey ?? null });
      rzp.open();
      setPhase("idle");
    } catch (e) {
      setPhase("error");
      toast.error(e instanceof Error ? e.message : "Checkout failed — please retry.");
    }
  };
  const busy = phase === "opening" || phase === "confirming";
  return (
    <span className="relative inline-flex">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Button
        onClick={start}
        disabled={disabled || busy}
        loading={phase === "opening"}
        aria-busy={busy}
        variant={variant}
        className={className}
      >
        {phase === "confirming" ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            Confirming payment…
          </>
        ) : (
          label
        )}
      </Button>
      {coin && (
        <m.span
          initial={{ opacity: 1, x: 0, y: 0 }}
          animate={{ opacity: 0, x: 90, y: -90 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none absolute right-0 top-0 text-gem"
          aria-hidden
        >
          <Gem className="h-6 w-6 fill-gem" />
        </m.span>
      )}
      {phase === "timeout" && (
        <span
          role="status"
          className="absolute left-0 top-full z-toast mt-1 w-56 rounded-lg border-2 bg-background p-2 text-xs"
        >
          Payment received — Pro activates as soon as Razorpay&apos;s webhook lands (usually
          seconds). Refresh Billing shortly.
        </span>
      )}
      <Dialog
        open={phase === "success"}
        onOpenChange={(o) => {
          if (!o) setPhase("idle");
        }}
      >
        <DialogContent className="text-center">
          <DialogHeader>
            <DialogTitle>Welcome to Pro</DialogTitle>
            <DialogDescription>
              Your payment is confirmed. Unlimited hearts unlocked.
            </DialogDescription>
          </DialogHeader>
          <m.span
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-success/15"
          >
            <svg viewBox="0 0 24 24" className="h-12 w-12 text-success" aria-hidden>
              <m.path
                d="M4 12.5 L9.5 18 L20 6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45 }}
              />
            </svg>
          </m.span>
          <p className="flex justify-center">
            <Badge variant="xp">
              <Check className="h-3 w-3" aria-hidden /> Pro active
            </Badge>
          </p>
          <Button onClick={() => setPhase("idle")}>Keep learning</Button>
        </DialogContent>
      </Dialog>
    </span>
  );
}
