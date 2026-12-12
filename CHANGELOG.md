# Changelog

## Phases 0–4 (production hardening)
- **Phase 0 (audit):** AUDIT.md with OWASP Top-10 + ASVS checklist; `.env`
  untracked, `.gitignore` fixed, `.env.example` added; secret-rotation and
  `git filter-repo` instructions (history still contains old secrets).
- **Phase 1 (hardening):** zod env validation; security headers/CSP; rate
  limiting; zod validation + authorization on all actions/APIs; admin-auth
  fix (unawaited `getIsAdmin`); scoped user-progress update (was unscoped);
  indexes + Drizzle migration; error/not-found pages; pino logging; Sentry
  configs; Vitest + Playwright + GitHub Actions CI; Husky/lint-staged/Prettier;
  SEO/PWA (sitemap/robots/manifest/service worker); accessibility fixes.
- **Phase 2 (Razorpay):** Stripe removed entirely. `config/plans.ts` (INR
  paise), `scripts/razorpay-setup.ts`, subscription + order flows, HMAC verify
  (`timingSafeEqual`), idempotent webhook (13 events, `webhook_events`),
  payments/subscriptions/invoices/coupons schema, billing page, dunning
  banner, admin refunds, `hasActiveSubscription` w/ grace, docs/PAYMENTS.md.
- **Phase 3 (content):** 27 courses (7 international + 20 Indian) as
  `content/<code>/course.json` (8 units × 5 lessons × 8 challenges; 7 challenge
  types, explanations, tags, romanization, RTL for Urdu/Sindhi); zod content
  schema, generator (→JSON for review), CI validator, idempotent seeder
  (`--lang=`), TTS pipeline + speechSynthesis fallback; Beta/draft workflow +
  mistake reports; next-intl UI locales (12), Noto fonts, Intl formatting.
- **Phase 4 (features):** timezone-aware streaks + freeze/repair + reminders;
  onboarding placement/goal/avatar; SM-2 practice queue; weekly leagues +
  Vercel Cron resets; quests with gem rewards; achievements; friends/follows
  + share OG cards; hearts regeneration (1/4h); referrals (7 Pro days);
  admin analytics/review queue/user search; Resend email; PostHog analytics;
  account export/deletion; privacy/terms/refund pages.
