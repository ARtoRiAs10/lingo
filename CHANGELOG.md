# Changelog

## Unreleased — production database repair (digest-error fix)

- Root cause of “An error occurred in the Server Components render” in production: Vercel's
  `DATABASE_URL` (Neon integration) points at `neondb`, which still held the pre-hardening
  tutorial schema, while local `.env` uses `lingo_prod`. Migrated + seeded `neondb` to the
  current schema; the old tutorial schema is preserved under `neondb.old_tutorial`. Both DBs
  must now be migrated+seeded together (see README “Deployment databases”).
- `/api/health` error text updated to describe the two-database setup instead of naming only `lingo_prod`.
- Owner's tutorial progress row carried into the new `user_progress` (Spanish, 160 pts preserved).

## Phase 1.5 — UI/UX overhaul & content depth

- All 27 courses expanded 8→20 units (foundation→elementary→intermediate→advanced→fluency:
  storytelling, hypotheticals, formal register, debate/idioms), 800 challenges/course, phrase-level
  advanced units, new `units.level` migration. Still Beta/draft pending native-speaker review.
- Design tokens (brand/success/warning/danger/XP/gem/heart/streak, shadows, radii, z, motion),
  light/dark themes (next-themes), Sora display + Noto Sans, primitives (Badge/Skeleton/Input/
  Select/Tabs/Tooltip/EmptyState, Button loading+chunky press), Ladle stories + `/design-system`.
- Framer Motion system (`lib/motion`, LazyMotion domAnimation, reduced-motion everywhere):
  page transitions, sliding nav/bottom-bar indicators, animated lesson (slides, shake/pop,
  hearts/XP/combo, confetti results, achievement/streak modals), learn path, leaderboard podium,
  shop/quest bursts, redesigned landing + Razorpay pricing, payment polling/success states.
- QA: Playwright visual screenshots (docs/screenshots/, landing verified), axe WCAG AA passing
  on landing (brand/streak tokens darkened to meet 4.5:1), bundle-analyzer wired; lesson route
  First Load 124→165 kB (budget overage recorded in docs/UI_CHANGELOG.md).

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
  - share OG cards; hearts regeneration (1/4h); referrals (7 Pro days);
    admin analytics/review queue/user search; Resend email; PostHog analytics;
    account export/deletion; privacy/terms/refund pages.
