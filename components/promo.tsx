import Link from "next/link";
import { Check, Crown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PLANS, formatINR } from "@/config/plans";

const PERKS = ["Unlimited hearts", "Streak freeze protection", "Every course unlocked"];

export const Promo = () => {
  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-gem/40 bg-gradient-to-br from-gem/20 via-card to-xp/15 p-5 shadow-2">
      <Crown
        className="pointer-events-none absolute -right-5 -top-5 h-28 w-28 rotate-12 text-gem/10"
        aria-hidden
      />
      <div className="relative flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gem text-white shadow-1">
          <Crown className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h3 className="font-display text-lg font-bold leading-tight text-foreground">
            Upgrade to Pro
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">Learn without limits.</p>
        </div>
      </div>
      <ul className="relative mt-4 space-y-1.5">
        {PERKS.map((perk) => (
          <li key={perk} className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Check className="h-4 w-4 shrink-0 text-success" aria-hidden /> {perk}
          </li>
        ))}
      </ul>
      <div className="relative mt-4">
        <Button variant="super" className="w-full" size="lg" asChild>
          <Link href="/shop">Go Pro</Link>
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          From {formatINR(PLANS.pro_monthly.amountPaise)}/month · cancel anytime
        </p>
      </div>
    </div>
  );
};
