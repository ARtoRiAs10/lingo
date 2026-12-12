/** Single source of truth for pricing. Amounts are in paise (INR subunits). */
export const CURRENCY = "INR" as const;
export type PlanKey = "pro_monthly" | "pro_yearly";
export const PLANS: Record<PlanKey, { key: PlanKey; name: string; amountPaise: number; currency: typeof CURRENCY; period: "monthly" | "yearly"; interval: 1; planIdEnv: string; description: string }> = {
  pro_monthly: { key: "pro_monthly", name: "Lingo Pro Monthly", amountPaise: 49900, currency: CURRENCY, period: "monthly", interval: 1, planIdEnv: "RAZORPAY_PLAN_PRO_MONTHLY_ID", description: "Unlimited hearts, streak freeze, all courses." },
  pro_yearly: { key: "pro_yearly", name: "Lingo Pro Yearly", amountPaise: 299900, currency: CURRENCY, period: "yearly", interval: 1, planIdEnv: "RAZORPAY_PLAN_PRO_YEARLY_ID", description: "Unlimited hearts, streak freeze, all courses. Best value." },
};
export type ShopItemKey = "hearts_refill" | "streak_freeze" | "gems_100" | "gems_500";
export const SHOP_ITEMS: Record<ShopItemKey, { key: ShopItemKey; name: string; amountPaise: number; currency: typeof CURRENCY }> = {
  hearts_refill: { key: "hearts_refill", name: "Hearts refill", amountPaise: 4900, currency: CURRENCY },
  streak_freeze: { key: "streak_freeze", name: "Streak freeze", amountPaise: 9900, currency: CURRENCY },
  gems_100: { key: "gems_100", name: "100 gems", amountPaise: 9900, currency: CURRENCY },
  gems_500: { key: "gems_500", name: "500 gems", amountPaise: 39900, currency: CURRENCY },
};
export function formatINR(paise: number, locale = "en-IN"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: CURRENCY }).format(paise / 100);
}
