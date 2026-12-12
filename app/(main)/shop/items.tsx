"use client";
import { useEffect, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { refillHearts } from "@/action/user-progress";
import { Button } from "@/components/ui/button";
import { RazorpayCheckoutButton } from "@/components/razorpay-checkout";
import { MAX_HEARTS, POINTS_TO_REFILL } from "@/constants";
import { PLANS, SHOP_ITEMS, formatINR } from "@/config/plans";
import { track } from "@/lib/analytics";
type Props = { hearts: number; points: number; hasActiveSubscription: boolean };
export const Items = ({ hearts, points, hasActiveSubscription }: Props) => {
  const [pending, startTransition] = useTransition();
  useEffect(()=>{ track("paywall_viewed", { surface: "shop" }); },[]);
  const onRefillHearts = () => {
    if (pending || hearts === MAX_HEARTS || points < POINTS_TO_REFILL) return;
    startTransition(() => { refillHearts().catch(() => toast.error("Something went wrong.")); });
  };
  return (<div className="w-full">
    <div className="flex w-full items-center gap-x-4 border-t-2 p-4 rounded-xl transition-transform duration-fast hover:-translate-y-1 hover:shadow-2">
      <Image src="/heart.svg" alt="" height={60} width={60} />
      <div className="flex-1"><p className="text-base font-bold text-neutral-700 lg:text-xl">Refill hearts</p><p className="text-sm text-muted-foreground">or buy a refill — {formatINR(SHOP_ITEMS.hearts_refill.amountPaise)}</p></div>
      <div className="flex gap-2">
        <Button onClick={onRefillHearts} disabled={pending || hearts === MAX_HEARTS || points < POINTS_TO_REFILL}>{hearts === MAX_HEARTS ? "full" : `${POINTS_TO_REFILL} pts`}</Button>
        {!hasActiveSubscription && <RazorpayCheckoutButton mode="order" itemKey="hearts_refill" label="Buy" />}
      </div>
    </div>
    <div className="flex w-full items-center gap-x-4 border-t-2 p-4 rounded-xl transition-transform duration-fast hover:-translate-y-1 hover:shadow-2 pt-8">
      <Image src="/unlimited.svg" alt="" height={60} width={60} />
      <div className="flex-1"><p className="text-base font-bold text-neutral-700 lg:text-xl">Unlimited hearts (Pro)</p><p className="text-sm text-muted-foreground">{formatINR(PLANS.pro_monthly.amountPaise)}/mo · {formatINR(PLANS.pro_yearly.amountPaise)}/yr</p></div>
      {hasActiveSubscription ? <a href="/billing"><Button>Manage plan</Button></a> : <div className="flex gap-2"><RazorpayCheckoutButton mode="subscription" planKey="pro_monthly" label="Monthly" /><RazorpayCheckoutButton mode="subscription" planKey="pro_yearly" label="Yearly" /></div>}
    </div>
    <div className="flex w-full items-center gap-x-4 border-t-2 p-4 rounded-xl transition-transform duration-fast hover:-translate-y-1 hover:shadow-2 pt-8">
      <Image src="/points.svg" alt="" height={60} width={60} />
      <div className="flex-1"><p className="text-base font-bold text-neutral-700 lg:text-xl">Streak freeze</p><p className="text-sm text-muted-foreground">Protect your streak for a missed day — {formatINR(SHOP_ITEMS.streak_freeze.amountPaise)}</p></div>
      <RazorpayCheckoutButton mode="order" itemKey="streak_freeze" label="Buy freeze" />
    </div>
    <div className="flex w-full items-center gap-x-4 border-t-2 p-4 rounded-xl transition-transform duration-fast hover:-translate-y-1 hover:shadow-2 pt-8">
      <Image src="/unlimited.svg" alt="" height={60} width={60} />
      <div className="flex-1"><p className="text-base font-bold text-neutral-700 lg:text-xl">Gem packs</p><p className="text-sm text-muted-foreground">100 gems {formatINR(SHOP_ITEMS.gems_100.amountPaise)} · 500 gems {formatINR(SHOP_ITEMS.gems_500.amountPaise)}</p></div>
      <div className="flex gap-2"><RazorpayCheckoutButton mode="order" itemKey="gems_100" label="100 gems" /><RazorpayCheckoutButton mode="order" itemKey="gems_500" label="500 gems" /></div>
    </div>
  </div>);
};
