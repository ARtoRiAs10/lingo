"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cancelSubscriptionAtPeriodEnd, resumeSubscription } from "@/action/subscription";
export function BillingActions({ hasSubscription, cancelAtPeriodEnd }: { hasSubscription: boolean; cancelAtPeriodEnd: boolean }) {
  const [pending, start] = useTransition();
  if (!hasSubscription) return null;
  return (<div className="flex gap-2">
    {cancelAtPeriodEnd
      ? <Button disabled={pending} onClick={()=>start(()=>{ resumeSubscription().then(()=>toast.success("Subscription resumed.")).catch(()=>toast.error("Could not resume.")); })}>Resume subscription</Button>
      : <Button variant="ghost" disabled={pending} onClick={()=>start(()=>{ cancelSubscriptionAtPeriodEnd().then(()=>toast.success("Will cancel at period end.")).catch(()=>toast.error("Could not cancel.")); })}>Cancel at period end</Button>}
  </div>);
}
