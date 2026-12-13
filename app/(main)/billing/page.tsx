import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import {
  CalendarDays,
  Check,
  CreditCard,
  Crown,
  Download,
  FileText,
  Lock,
  Receipt,
} from "lucide-react";
import db from "@/db/drizzle";
import { invoices, payments, subscriptions, userProgress } from "@/db/schema";
import { PLANS, formatINR } from "@/config/plans";
import { BillingActions } from "@/components/billing-actions";
import { RazorpayCheckoutButton } from "@/components/razorpay-checkout";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

const STATUS_VARIANTS: Record<string, "success" | "danger" | "warning" | "outline"> = {
  active: "success",
  captured: "success",
  authorized: "success",
  processed: "success",
  halted: "danger",
  pending: "warning",
  failed: "danger",
  cancelled: "danger",
  created: "outline",
  refunded: "warning",
};

const PRO_PERKS = [
  "Unlimited hearts — never refill again",
  "Automatic streak freeze protection",
  "Every course, including Beta languages",
];

export default async function BillingPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");
  const sub = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.userId, userId),
    orderBy: [desc(subscriptions.createdAt)],
  });
  const pays = await db.query.payments.findMany({
    where: eq(payments.userId, userId),
    orderBy: [desc(payments.createdAt)],
    limit: 50,
  });
  const invs = await db.query.invoices.findMany({
    where: eq(invoices.userId, userId),
    orderBy: [desc(invoices.createdAt)],
    limit: 50,
  });

  // Granted Pro (owner/referral proUntil with no Razorpay row) must display
  // as Pro too — entitlements already treat it as active everywhere else.
  const prog = await db.query.userProgress.findFirst({
    where: eq(userProgress.userId, userId),
    columns: { proUntil: true },
  });
  const proByGrant = !sub && !!prog?.proUntil && prog.proUntil.getTime() > Date.now();
  const hasPro = !!sub || proByGrant;
  const periodEnd = sub?.currentPeriodEnd ?? (proByGrant ? prog!.proUntil : null);
  const planName = sub
    ? (PLANS[sub.planKey as keyof typeof PLANS]?.name ?? sub.planKey)
    : proByGrant
      ? "Lingo Pro"
      : "Free";
  const statusVariant =
    STATUS_VARIANTS[(sub?.status || (proByGrant ? "active" : "") || "").toLowerCase()] ?? "outline";
  const isProblem = sub?.status === "halted" || sub?.status === "pending";
  const yearlyPerMonth = Math.round(PLANS.pro_yearly.amountPaise / 12 / 100);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6">
      <PageHeader
        icon={CreditCard}
        title="Billing"
        subtitle="Manage your Lingo Pro subscription, payments and receipts."
        tileClassName="border-gem/30 bg-gem/10 text-gem"
      />

      <section
        aria-label="Current plan"
        className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-1"
      >
        <div
          className={cn(
            "flex flex-wrap items-center gap-4 p-5",
            hasPro ? "bg-gradient-to-br from-gem/15 via-card to-xp/10" : "",
          )}
        >
          <span
            className={cn(
              "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2",
              hasPro
                ? "border-gem/40 bg-gem text-white shadow-1"
                : "border-border bg-muted text-muted-foreground",
            )}
          >
            {hasPro ? (
              <Crown className="h-7 w-7" aria-hidden />
            ) : (
              <CreditCard className="h-7 w-7" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-foreground">
                {hasPro ? planName : "Free plan"}
              </h2>
              {hasPro && (
                <Badge variant={statusVariant} className="capitalize">
                  {sub?.status ?? "Active"}
                </Badge>
              )}
            </div>
            {periodEnd ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
                {sub?.cancelAtPeriodEnd ? "Access until" : "Current period ends"}{" "}
                <strong className="text-foreground">
                  {new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(periodEnd)}
                </strong>
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                Core lessons are free forever. Go Pro to remove heart limits.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4 p-5 pt-0">
          {sub?.cancelAtPeriodEnd && (
            <p
              role="status"
              className="rounded-xl border-2 border-warning/40 bg-warning/10 p-3 text-sm font-bold text-warning"
            >
              Your subscription cancels at period end — resume any time before then to keep Pro
              uninterrupted.
            </p>
          )}
          {isProblem && (
            <p
              role="alert"
              className="rounded-xl border-2 border-danger/40 bg-danger/10 p-3 text-sm font-bold text-danger"
            >
              Payment issue: your subscription is {sub.status}. Update your payment method to avoid
              losing Pro.
            </p>
          )}

          <ul className="grid gap-2 sm:grid-cols-3" aria-label="Pro includes">
            {PRO_PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> {perk}
              </li>
            ))}
          </ul>

          <BillingActions hasSubscription={!!sub} cancelAtPeriodEnd={!!sub?.cancelAtPeriodEnd} />

          {!sub && !proByGrant && (
            <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <div className="rounded-xl border-2 border-border bg-background p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Monthly
                </p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums text-foreground">
                  {formatINR(PLANS.pro_monthly.amountPaise)}
                  <span className="text-base font-bold text-muted-foreground"> /month</span>
                </p>
                <p className="mb-3 mt-1 text-sm text-muted-foreground">
                  Flexible. Cancel at period end anytime.
                </p>
                <RazorpayCheckoutButton
                  mode="subscription"
                  planKey="pro_monthly"
                  label="Go Monthly"
                  className="w-full"
                />
              </div>
              <div className="relative rounded-xl border-2 border-gem/50 bg-background p-4 shadow-2">
                <Badge variant="warning" className="absolute -top-3 right-4">
                  Best value · Save ~50%
                </Badge>
                <p className="text-xs font-bold uppercase tracking-wide text-gem">Yearly</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums text-foreground">
                  {formatINR(PLANS.pro_yearly.amountPaise)}
                  <span className="text-base font-bold text-muted-foreground"> /year</span>
                </p>
                <p className="mb-3 mt-1 text-sm text-muted-foreground">
                  ≈ ₹{yearlyPerMonth}/month, billed yearly.
                </p>
                <RazorpayCheckoutButton
                  mode="subscription"
                  planKey="pro_yearly"
                  label="Go Yearly"
                  variant="super"
                  className="w-full"
                />
              </div>
            </div>
          )}

          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden /> Secure payments by Razorpay · UPI,
            cards, netbanking &amp; wallets · Cancel anytime, no questions asked
          </p>
        </div>
      </section>

      <section aria-label="Payment history" className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
          <Receipt className="h-5 w-5 text-xp" aria-hidden /> Payment history
        </h2>
        {pays.length === 0 ? (
          <EmptyState
            title="No payments yet"
            description="Subscription payments and shop purchases will appear here."
          />
        ) : (
          <ul className="divide-y-2 divide-border overflow-hidden rounded-2xl border-2 border-border bg-card shadow-1">
            {pays.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="font-display text-lg font-bold tabular-nums text-foreground">
                  {formatINR(p.amount)}
                </span>
                <Badge
                  variant={STATUS_VARIANTS[(p.status || "").toLowerCase()] ?? "outline"}
                  className="capitalize"
                >
                  {p.status}
                </Badge>
                <span className="min-w-0 flex-1 truncate text-sm capitalize text-muted-foreground">
                  {p.type}
                </span>
                <time
                  className="text-sm tabular-nums text-muted-foreground"
                  dateTime={p.createdAt.toISOString()}
                >
                  {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(p.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Receipts" className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
          <FileText className="h-5 w-5 text-gem" aria-hidden /> Receipts
        </h2>
        {invs.length === 0 ? (
          <EmptyState
            title="No receipts yet"
            description="Downloadable GST invoices for your payments will appear here."
          />
        ) : (
          <ul className="divide-y-2 divide-border overflow-hidden rounded-2xl border-2 border-border bg-card shadow-1">
            {invs.map((i) => (
              <li key={i.id}>
                <a
                  href={`/api/billing/receipt/${i.id}`}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent"
                  aria-label={`Download invoice ${i.id}`}
                >
                  <FileText className="h-5 w-5 shrink-0 text-gem" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-foreground">
                      Invoice #{i.id}
                    </span>
                    <span className="block text-xs tabular-nums text-muted-foreground">
                      {formatINR(i.amount)}
                    </span>
                  </span>
                  <Download
                    className="h-5 w-5 shrink-0 text-muted-foreground transition-colors group-hover:text-brand"
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
