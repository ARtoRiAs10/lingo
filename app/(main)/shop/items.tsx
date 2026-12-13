"use client";
import { useEffect, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Crown, Gem, Heart, Snowflake } from "lucide-react";
import { refillHearts } from "@/action/user-progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RazorpayCheckoutButton } from "@/components/razorpay-checkout";
import { MAX_HEARTS, POINTS_TO_REFILL } from "@/constants";
import { PLANS, SHOP_ITEMS, formatINR } from "@/config/plans";
import { track } from "@/lib/analytics";

type Props = { hearts: number; points: number; hasActiveSubscription: boolean };

const cardClass =
  "rounded-2xl border-2 border-border bg-card p-5 shadow-1 transition-all duration-fast hover:-translate-y-0.5 hover:shadow-2";

export const Items = ({ hearts, points, hasActiveSubscription }: Props) => {
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    track("paywall_viewed", { surface: "shop" });
  }, []);
  const onRefillHearts = () => {
    if (pending || hearts === MAX_HEARTS || points < POINTS_TO_REFILL) return;
    startTransition(() => {
      refillHearts().catch(() => toast.error("Something went wrong."));
    });
  };
  const heartsFull = hearts === MAX_HEARTS;
  const canRefill = !pending && !heartsFull && points >= POINTS_TO_REFILL;
  const yearlyPerMonth = Math.round(PLANS.pro_yearly.amountPaise / 12 / 100);

  return (
    <div className="w-full space-y-4">
      {/* Pro — featured */}
      <section
        aria-label="Lingo Pro"
        className="relative overflow-hidden rounded-2xl border-2 border-gem/40 bg-gradient-to-br from-gem/15 via-card to-xp/10 p-5 shadow-2"
      >
        <Crown
          className="pointer-events-none absolute -right-5 -top-5 h-28 w-28 rotate-12 text-gem/10"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gem text-white shadow-1">
            <Crown className="h-8 w-8" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-foreground">Lingo Pro</h2>
              {hasActiveSubscription ? (
                <Badge variant="success">Pro active</Badge>
              ) : (
                <Badge variant="warning">Best value yearly</Badge>
              )}
            </div>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Unlimited hearts, automatic streak protection and every course unlocked — no ads, no
              limits.
            </p>
          </div>
        </div>
        {hasActiveSubscription ? (
          <div className="relative mt-5 flex flex-wrap items-center gap-3">
            <p className="text-sm font-bold text-success">You have unlimited hearts. Nice!</p>
            <Button asChild variant="super" className="ml-auto">
              <Link href="/billing">Manage plan</Link>
            </Button>
          </div>
        ) : (
          <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border-2 border-border bg-card/80 p-4 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Monthly
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                {formatINR(PLANS.pro_monthly.amountPaise)}
                <span className="text-sm font-bold text-muted-foreground"> /month</span>
              </p>
              <RazorpayCheckoutButton
                mode="subscription"
                planKey="pro_monthly"
                label="Go Monthly"
              />
            </div>
            <div className="rounded-xl border-2 border-gem/50 bg-card/80 p-4 shadow-1 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-wide text-gem">
                Yearly · best value
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                {formatINR(PLANS.pro_yearly.amountPaise)}
                <span className="text-sm font-bold text-muted-foreground"> /year</span>
              </p>
              <p className="mb-2 text-sm text-muted-foreground">
                ≈ ₹{yearlyPerMonth}/month, billed yearly. Save ~50%.
              </p>
              <RazorpayCheckoutButton
                mode="subscription"
                planKey="pro_yearly"
                label="Go Yearly"
                variant="super"
              />
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Refill hearts */}
        <section aria-label="Refill hearts" className={cardClass}>
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-danger/20 bg-danger/10">
              <Heart className="h-6 w-6 fill-heart text-heart" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold text-foreground">Refill hearts</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Back to {MAX_HEARTS} hearts for {POINTS_TO_REFILL} pts, or{" "}
                {formatINR(SHOP_ITEMS.hearts_refill.amountPaise)}.
              </p>
            </div>
          </div>
          {hasActiveSubscription ? (
            <p className="mt-4">
              <Badge variant="success" className="px-3 py-1.5 text-sm normal-case">
                Included with Pro — hearts never run out
              </Badge>
            </p>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  onClick={onRefillHearts}
                  disabled={!canRefill}
                  aria-label={
                    heartsFull ? "Hearts are full" : `Refill hearts for ${POINTS_TO_REFILL} points`
                  }
                >
                  {heartsFull ? "Hearts full" : `${POINTS_TO_REFILL} pts · Refill`}
                </Button>
                <RazorpayCheckoutButton
                  mode="order"
                  itemKey="hearts_refill"
                  label={`Buy · ${formatINR(SHOP_ITEMS.hearts_refill.amountPaise)}`}
                />
              </div>
              {!heartsFull && points < POINTS_TO_REFILL && (
                <p className="mt-2 text-xs font-bold text-muted-foreground">
                  You need {POINTS_TO_REFILL - points} more XP to refill with points.
                </p>
              )}
            </>
          )}
        </section>

        {/* Streak freeze */}
        <section aria-label="Streak freeze" className={cardClass}>
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-xp/20 bg-xp/10">
              <Snowflake className="h-6 w-6 text-xp" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold text-foreground">Streak freeze</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Protect your streak for a missed day — one freeze covers one day.
              </p>
            </div>
          </div>
          <div className="mt-4">
            <RazorpayCheckoutButton
              mode="order"
              itemKey="streak_freeze"
              label={`Buy freeze · ${formatINR(SHOP_ITEMS.streak_freeze.amountPaise)}`}
            />
          </div>
        </section>
      </div>

      {/* Gem packs */}
      <section aria-label="Gem packs" className={cardClass}>
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-gem/20 bg-gem/10">
            <Gem className="h-6 w-6 fill-gem text-gem" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-foreground">Gem packs</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Gems reward quest progress and unlock extras in the shop.
            </p>
          </div>
        </div>
        <ul className="mt-4 divide-y-2 divide-border overflow-hidden rounded-xl border-2 border-border">
          {[
            {
              key: "gems_100" as const,
              label: "100 gems",
              note: formatINR(SHOP_ITEMS.gems_100.amountPaise),
            },
            {
              key: "gems_500" as const,
              label: "500 gems",
              note: `${formatINR(SHOP_ITEMS.gems_500.amountPaise)} · best per-gem value`,
              badge: true,
            },
          ].map((pack) => (
            <li
              key={pack.key}
              className="flex flex-wrap items-center gap-3 bg-background px-4 py-3"
            >
              <Gem className="h-5 w-5 shrink-0 fill-gem text-gem" aria-hidden />
              <p className="min-w-0 flex-1">
                <span className="font-bold text-foreground">{pack.label}</span>{" "}
                <span className="text-sm tabular-nums text-muted-foreground">{pack.note}</span>
                {pack.badge && (
                  <Badge variant="warning" className="ml-2 align-middle">
                    Best value
                  </Badge>
                )}
              </p>
              <RazorpayCheckoutButton
                mode="order"
                itemKey={pack.key}
                label={`Buy · ${formatINR(SHOP_ITEMS[pack.key].amountPaise)}`}
              />
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Secure payments by Razorpay · UPI, cards, netbanking &amp; wallets · Pro renews
        automatically, cancel anytime in Billing.
      </p>
    </div>
  );
};
