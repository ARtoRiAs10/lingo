# Lingo

Duolingo-style language learning: Next.js 14 (App Router) · TypeScript (strict)
· Drizzle ORM + Neon Postgres · Clerk auth · Tailwind/shadcn-ui · Zustand
· Razorpay payments (INR) · next-intl UI localisation.

## Setup

```bash
npm install
cp .env.example .env.local   # fill values — NEVER commit .env (see AUDIT.md §2)
npm run db:migrate           # Drizzle migrations (drizzle/)
npm run db:seed -- --lang=es # seed one course, or omit --lang for all 27
npm run dev                  # http://localhost:3000
```

Payments: see **docs/PAYMENTS.md** (Razorpay test keys, `npm run razorpay:setup`,
webhook registration). Content review: **docs/CONTENT_REVIEW.md**.

## Deployment databases — read this before debugging "Server Components render" errors

Local `.env` points at Neon database **`lingo_prod`**, but the Vercel–Neon
integration sets `DATABASE_URL` to database **`neondb`** on the _same_ Neon
endpoint. **Both databases must be migrated + seeded with the current schema.**
If the deployed DB still has an old/absent schema, every DB-backed page throws
and the browser only shows Next's opaque digest error
(“An error occurred in the Server Components render…”) — check
`/api/health` first (reports `ok`, `databaseName`, course count).

```bash
# sync the Vercel-pointed DB (neondb) — same host/creds, only the path changes:
export DATABASE_URL="<your .env DATABASE_URL with /neondb as the path>"
npm run db:migrate && npm run db:seed
# ...then unset/override back to lingo_prod for local work (.env is untouched)
```

Whenever you add a migration (`npm run db:generate`), re-run migrate+seed
against **both** databases, or fix Vercel's `DATABASE_URL` to `lingo_prod`
(dashboard → Settings → Environment Variables → redeploy; the Neon integration
may re-overwrite it, which is why syncing both is the durable setup).
Historical note: the original tutorial schema that used to live in `neondb`
is preserved under the `old_tutorial` schema in `neondb` (not served by the app).

## Environment variables

See `.env.example` — Clerk keys, `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`,
`CLERK_ADMIN_IDS`, Razorpay keys + plan IDs + webhook secret, and optional
Upstash/Sentry/Resend/PostHog/`CRON_SECRET`. Validation: `lib/env.ts` (zod).

## Scripts

| Script                                | Purpose                                                  |
| ------------------------------------- | -------------------------------------------------------- |
| `npm run dev` / `build` / `start`     | Next.js app                                              |
| `npm run lint` · `typecheck` · `test` | quality gates (Vitest)                                   |
| `npm run db:generate` · `db:migrate`  | Drizzle migrations                                       |
| `npm run db:seed -- --lang=ja`        | idempotent per-language seeder                           |
| `npm run content:generate`            | draft `content/<code>/course.json` for human review      |
| `npm run content:validate`            | CI content validator (script/options/depth)              |
| `npm run content:audio`               | Google TTS audio generation (speechSynthesis fallback)   |
| `npm run razorpay:setup`              | create Razorpay Pro plans, print plan IDs                |
| Playwright e2e                        | `npx playwright test` (config in `playwright.config.ts`) |

## Architecture

```
Browser ──► Next.js (App Router)
  ├─ (marketing) /  /privacy /terms /refund-policy
  ├─ (main) /learn /courses /lesson/[id] /shop /quests /leaderboard
  │         /billing /onboarding /practice /friends /account
  ├─ /share/[userId] (+ OG image)        /admin (server-gated react-admin)
  ├─ Server actions (zod + rate-limited): progress, hearts, streak, friends…
  ├─ API: /api/razorpay/{subscription,order,verify,webhook,refund}
  │       /api/cron/{daily,weekly} (CRON_SECRET) · /api/account/export
  └─ lib/: env · logger(pino) · rate-limit · entitlements · progression(SM-2/streak/leagues)
           razorpay signature/events · email(Resend) · analytics(PostHog) · i18n
DB: Neon Postgres via Drizzle (migrations in drizzle/) — courses→units→lessons→
challenges→options; user_progress; subscriptions/payments/invoices/webhook_events.
```

## Adding a language

1. Add the language to `scripts/generate-content.ts` (meta + word list aligned
   to `CONCEPTS`), run `npm run content:generate -- --lang=<code>`.
2. Native-speaker review of `content/<code>/course.json` (set
   `reviewStatus:"reviewed"`, `isPublished:true`) — see docs/CONTENT_REVIEW.md.
3. `npm run content:validate && npm run db:seed -- --lang=<code>`.
4. Optionally add UI strings in `messages/<locale>.json` + font coverage.

## Quality / security

CI (`.github/workflows/ci.yml`): lint → typecheck → Vitest → content
validation → build → audit. Husky + lint-staged + Prettier locally.
Security posture & history: **AUDIT.md** (incl. OWASP re-check §14).
Payments: **docs/PAYMENTS.md**. Changelog: **CHANGELOG.md**.
