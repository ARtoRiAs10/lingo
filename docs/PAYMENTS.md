# Payments — Razorpay (INR, paise)

Stripe has been fully removed. Prices live in `config/plans.ts`:
Pro Monthly ₹499 (49900 paise), Pro Yearly ₹2,999 (299900 paise), recurring via Razorpay Subscriptions.
One-time shop items via Orders API: hearts refill (₹49), streak freeze (₹99), gems 100 (₹99) / 500 (₹399).

## Setup (manual, owner)
1. Razorpay Dashboard → Settings → API Keys: create **test** keys (`rzp_test_…`).
   Put them in `.env` as `RAZORPAY_KEY_ID`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
   Live keys only at launch; test vs live is entirely determined by which key pair you configure.
2. Create plans: `npx tsx scripts/razorpay-setup.ts` → copy printed `plan_…` ids into
   `RAZORPAY_PLAN_PRO_MONTHLY_ID` / `RAZORPAY_PLAN_PRO_YEARLY_ID`.
3. Webhook: Dashboard → Settings → Webhooks → add
   `https://<your-domain>/api/razorpay/webhook` with a generated secret
   (`openssl rand -hex 32`) → `RAZORPAY_WEBHOOK_SECRET`. Subscribe to:
   `payment.captured`, `payment.failed`, `order.paid`, `subscription.authenticated`,
   `subscription.activated`, `subscription.charged`, `subscription.pending`,
   `subscription.halted`, `subscription.cancelled`, `subscription.completed`,
   `subscription.paused`, `subscription.resumed`, `refund.processed`.
   Local dev: expose via `ngrok http 3000` and use that URL.
4. Merchant onboarding (live): complete KYC + add website URL, and publish the
   Privacy Policy (`/privacy`), Terms (`/terms`) and Refund Policy (`/refund-policy`)
   pages — Razorpay verifies these during application review.

## Flows
- Subscription: `POST /api/razorpay/subscription {planKey}` (auth) creates a Razorpay
  Subscription with `notes:{userId, planKey}`. Client opens Checkout (`checkout.js`
  via `next/script`, UPI/cards/netbanking/wallets). Success → `POST /api/razorpay/verify`.
- One-time: `POST /api/razorpay/order {itemKey}` with `notes:{userId,itemKey}`.
- Verify: HMAC-SHA256 `payment_id|subscription_id` (subscriptions) or
  `order_id|payment_id` (orders), compared with `crypto.timingSafeEqual` in
  `lib/razorpay-signature.ts`. **The client callback never grants Pro** — the
  webhook is the source of truth (`app/api/razorpay/webhook/route.ts`).
- Webhook: reads the RAW body (`req.text()`), verifies `x-razorpay-signature`
  against `RAZORPAY_WEBHOOK_SECRET`, dedupes on `x-razorpay-event-id` in
  `webhook_events`, maps events via `lib/razorpay-events.ts` (13 events),
  upserts `subscriptions`/`payments`/`invoices`, grants shop items.
- Entitlement: `hasActiveSubscription(userId)` (`lib/entitlements.ts`) — active
  statuses + 3-day grace after `currentPeriodEnd`, or referral `proUntil`.
  Pro benefits (unlimited hearts etc.) are enforced server-side in actions.
- Billing page `/billing`: current plan, next charge date, payment history,
  receipt downloads (`/api/billing/receipt/:id`), cancel-at-cycle-end
  (`subscriptions.cancel(id, true)`) and resume (`cancelScheduledChanges`).
- Refunds: `POST /api/razorpay/refund` — **admin-only** (server allowlist/role),
  `payments.refund(paymentId, {amount?})` in paise.
- Coupons: internal `coupons` table; `POST /api/coupons/validate {code}`.
  (Razorpay Offers can be layered on later via `offer_id`.)
- Dunning: halted/pending subscriptions render a banner on `/learn` and `/billing`.

## Test mode
Use Razorpay test instruments from the official docs: test card
`4111 1111 1111 1111` (any future expiry/CVV), UPI `success@razorpay` for success
and `failure@razorpay` for failure flows. Verify with the Razorpay Dashboard's
test-mode payments list and keep `RAZORPAY_WEBHOOK_SECRET` unique per environment.

## Rules
Never log secrets, signatures, or card data (logger redacts them). All amounts
are integer paise. Signature/webhook unit tests: `tests/razorpay.test.ts`.
