import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import db from "@/db/drizzle";
import { invoices, payments, subscriptions } from "@/db/schema";
import { PLANS, formatINR } from "@/config/plans";
import { BillingActions } from "@/components/billing-actions";
import { RazorpayCheckoutButton } from "@/components/razorpay-checkout";
export default async function BillingPage() {
  const { userId } = await auth(); if (!userId) redirect("/");
  const sub = await db.query.subscriptions.findFirst({ where: eq(subscriptions.userId, userId), orderBy: [desc(subscriptions.createdAt)] });
  const pays = await db.query.payments.findMany({ where: eq(payments.userId, userId), orderBy: [desc(payments.createdAt)], limit: 50 });
  const invs = await db.query.invoices.findMany({ where: eq(invoices.userId, userId), orderBy: [desc(invoices.createdAt)], limit: 50 });
  return (<main className="mx-auto max-w-2xl space-y-6 p-6">
    <h1 className="text-2xl font-bold">Billing</h1>
    <section aria-label="Current plan" className="rounded-xl border-2 p-4 space-y-2">
      <p><strong>Current plan:</strong> {sub ? `${PLANS[sub.planKey as keyof typeof PLANS]?.name ?? sub.planKey} (${sub.status})` : "Free"}</p>
      {sub?.currentPeriodEnd && <p><strong>Next charge / period end:</strong> {new Intl.DateTimeFormat("en-IN",{dateStyle:"long"}).format(sub.currentPeriodEnd)}</p>}
      {sub?.cancelAtPeriodEnd && <p className="text-amber-600">Cancels at period end — resume any time before then.</p>}
      {(sub?.status==="halted" || sub?.status==="pending") && <p role="alert" className="text-rose-600">Payment issue: your subscription is {sub.status}. Update your payment method to avoid losing Pro.</p>}
      <BillingActions hasSubscription={!!sub} cancelAtPeriodEnd={!!sub?.cancelAtPeriodEnd} />
      {!sub && <div className="flex gap-2"><RazorpayCheckoutButton mode="subscription" planKey="pro_monthly" label={`Pro Monthly — ${formatINR(PLANS.pro_monthly.amountPaise)}`} /><RazorpayCheckoutButton mode="subscription" planKey="pro_yearly" label={`Pro Yearly — ${formatINR(PLANS.pro_yearly.amountPaise)}`} /></div>}
    </section>
    <section aria-label="Payment history"><h2 className="text-lg font-bold">Payment history</h2>
      {pays.length===0 ? <p className="text-muted-foreground">No payments yet.</p> : <ul className="space-y-1">{pays.map(p=>(<li key={p.id} className="flex justify-between border-b py-1"><span>{formatINR(p.amount)} · {p.status} · {p.type}</span><span className="text-muted-foreground">{new Intl.DateTimeFormat("en-IN",{dateStyle:"medium"}).format(p.createdAt)}</span></li>))}</ul>}
    </section>
    <section aria-label="Receipts"><h2 className="text-lg font-bold">Receipts</h2>
      {invs.length===0 ? <p className="text-muted-foreground">No receipts yet.</p> : <ul className="space-y-1">{invs.map(i=>(<li key={i.id}><a className="underline" href={`/api/billing/receipt/${i.id}`}>Invoice #{i.id} — {formatINR(i.amount)}</a></li>))}</ul>}
    </section>
  </main>);
}
