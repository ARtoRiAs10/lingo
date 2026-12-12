# AUDIT — Lingo (Phase 0)

> **Date:** 2026-12-12 · **Baseline commit:** `f6188c1 Add files via upload` (master) ·
> **Scope read in full:** `action/`, `app/`, `components/`, `config/`, `db/`, `lib/`,
> `scripts/`, `store/`, `middleware.ts`, `constants.ts`, `next.config.mjs`,
> `drizzle.config.ts`, plus `package.json`, `tailwind.config.ts`, `README.md`.
> **Method:** manual review of every file above + `npm run lint`, `tsc --noEmit`,
> `next build`, `npm audit`. No feature work was done in this phase.
> Line numbers refer to the baseline commit.

---

## 1. Baseline results

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` (`next lint`) | ✅ Pass — no ESLint warnings/errors |
| Typecheck | `npx tsc --noEmit` (strict, `tsconfig.json`) | ✅ Pass — 0 errors |
| Build (extra) | `npm run build` | ✅ Pass — 19 routes generated |
| Dependencies | `npm audit` | ❌ **48 vulnerabilities: 4 critical, 32 high, 12 moderate** |
| Tests | — | ❌ **None.** No test runner, no `test` script, no `*.test.*`/`*.spec.*` files |
| CI | — | ❌ **None.** No `.github/workflows`, no Husky/lint-staged/Prettier config |

> Lint/typecheck/build passing does **not** mean the app is safe: the worst
> findings below (unawaited admin check, missing `WHERE`, secrets in git) are
> runtime/logic flaws that neither ESLint nor `tsc` currently catches.

---

## 2. 🚨 Secrets committed to git — `.env` (CRITICAL, P0)

`.env` was tracked by git and present at HEAD. It contained (names only —
values are **not** reproduced here):

`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`,
`STRIPE_API_KEY`, `NEXT_PUBLIC_APP_URL`, `STRIPE_WEBHOOK_SECRET`, `CLERK_ADMIN_IDS`.

- First committed in `0b857f6` ("footer added", 2025-04-10); touched by
  `84e27af`, `1556df8`, `0d81756`, `5f9a3db`, `39a7629` — i.e. in history for
  the life of the repo, on a **public** GitHub remote.
- `.gitignore` only ignored `.env*.local`, so this was inevitable, not a slip.

### What was done in this phase

- `git rm --cached .env` — untracked at HEAD; the local `.env` file is kept on
  disk (still needed for local dev) but is no longer committed.
- `.gitignore` now ignores `.env`, `.env.*` (except `!.env.example`).
- `.env.example` created with the same keys and **placeholder values only**.
- Verification: `git ls-files | grep env` shows only `.env.example`;
  `git check-ignore .env` matches.

### ⚠️ History purge + mandatory rotation (owner action, cannot be automated away)

Removing the file at HEAD does **not** remove it from history. Every secret
above must be treated as **compromised and rotated**, regardless of any purge:

| Secret | Rotate at | Notes |
|---|---|---|
| `CLERK_SECRET_KEY` | Clerk dashboard → API keys | Roll the secret key; publishable key is public by design but roll both for cleanliness |
| `DATABASE_URL` (Neon password) | Neon console → reset password / new role | Old connection string must stop working everywhere (Vercel env too) |
| `STRIPE_API_KEY` | Stripe dashboard / Developers → API keys | Use restricted keys where possible; this key is replaced by Razorpay in Phase 2 |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Webhooks → signing secret | Roll together with the API key |
| `CLERK_ADMIN_IDS` | Re-issue via env only | User IDs are identifiers, not secrets, but re-confirm the allowlist after rotation |

History purge (local clone; needs a **force-push** by the repo owner, and
GitHub may retain cached copies — contact GitHub Support to purge if needed):

```bash
pip install git-filter-repo          # or: brew/pipx install git-filter-repo
git filter-repo --path .env --invert-paths --force
# verify:
git log --all --oneline -- .env      # expect: (no output)
git ls-files | grep -E '^\.env$'     # expect: (no output)
git remote add origin https://github.com/ARtoRiAs10/lingo.git   # filter-repo drops remotes for safety
git push --force --all origin        # ⚠️ rewrites public history — coordinate with collaborators first
```

This clone was purged locally where possible (status in §13); the public
GitHub remote still contains the secrets until the owner force-pushes the
rewritten history. **Rotation is mandatory regardless** — a purge only stops
while the secrets were public already has them. Check Clerk/Neon/Stripe
usage logs for unknown sessions/connections between 2025-04-10 and rotation.

---

## 3. Security findings

### S1. CRITICAL — Admin API auth check never fails (all 25 handlers)
`lib/admin.ts:4` exports an **async** `getIsAdmin()`. Every handler in
`app/api/{courses,units,lessons,challenges,challengeOptions}/route.ts` and
`app/api/**/[id]/route.ts` (25 occurrences) does:

```ts
const isAdmin = getIsAdmin();          // ❌ Promise<boolean>, always truthy
if (!isAdmin) return new NextResponse("Unauthorized.", { status: 401 });
```

`!Promise` is always `false`, so the guard is dead code: **anyone who can
reach these routes can GET/POST/PUT/DELETE courses, units, lessons,
challenges and options.** `tsc` doesn't catch it (truthiness check on a
Promise is legal TS). The one correct usage is `app/admin/page.tsx:11`
(`await getIsAdmin()`), which only protects the page shell, not the APIs it
calls. `middleware.ts` provides no backstop: it never calls `auth.protect()`
(anywhere in the repo), so unauthenticated requests reach the handlers.

### S2. CRITICAL — `upsertUserProgress` updates **every user's row**
`action/user-progress.ts:31-35`: the update branch has **no `.where(...)`**:

```ts
await db.update(userProgress).set({ activeCourseId: courseId, /* … */ });
```

Drizzle without `where` updates the whole table — switching course overwrites
`activeCourseId`/`userName`/`userImageSrc` for **all** users. Data-corruption
+ cross-user write (broken access control) in one line. TypeScript is happy.

### S3. No server-side input validation anywhere
- Server actions (`upsertUserProgress(courseId)`, `reduceHearts(challengeId)`,
  `upsertChallengeProgress(challengeId)`, `refillHearts()`) accept bare
  TypeScript numbers — runtime callers can pass strings, negatives, `NaN`,
  huge ints or objects. No `zod` (not even a dependency) on any input.
- API routes cast bodies unsafely and mass-assign them:
  `const body = (await req.json()) as typeof courses.$inferSelect` then
  `values({ ...body })` / `set({ ...body })` in all 10 route files. A caller
  can set `id` (PK) or any column, including on `PUT` where react-admin also
  round-trips `id`.
- Route params are typed `{ courseId: number }` etc. but Next.js params are
  **strings** at runtime; they are passed straight to `eq(col, params.x)`
  with no `parseInt`/validation.

### S4. Hearts/XP integrity: the client is trusted
- `app/lesson/quiz.tsx` receives `challengeOptions` **including the `correct`
  boolean** and decides correctness client-side (line 117), then calls the
  server actions. `upsertChallengeProgress` never verifies an answer was
  correct — anyone can enumerate `challengeId`s and call it directly to farm
  +10 points each.
- Practice branch grants `+1 heart, +10 points` on **every** call for an
  existing progress row (`action/challenge-progress.ts`), with no once-per-day
  or attempt limit — repeatable farming via direct action invocation.
- `reduceHearts` / `refillHearts` / `upsertChallengeProgress` are
  read-modify-write with **no transactions and no atomic increments**
  (points/hearts computed from a stale snapshot): concurrent calls race,
  double-spend points on refill, lose heart decrements, or duplicate
  `challengeProgress` rows (there is no `unique(userId, challengeId)` either).

### S5. Broken admin allowlist parsing
`lib/admin.ts:6`: `process.env.CLERK_ADMIN_IDS?.split(", ")` requires
comma+**space**. `CLERK_ADMIN_IDS=user_a,user_b` (the natural format) yields
one giant string that matches nobody → admins silently locked out (fails
closed, but brittle). Also `adminIds?.indexOf(userId) !== -1` relies on
`undefined?.indexOf` → `undefined !== -1` → `true`… guarded only by the
earlier `if (!userId)`. Fragile; replace with a trimmed `split(",")` set or a
Clerk role/claim in Phase 1.

### S6. Wildcard CORS + no security headers
`next.config.mjs` sets `Access-Control-Allow-Origin: *` with
`Authorization` allowed on **all** `/api/*`, plus a nonsense
`Content-Range: bytes : 0-9/*` header on every API response. There are **no**
security headers anywhere (no CSP, HSTS, `X-Content-Type-Options`,
`X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`).

### S7. Middleware does not actually protect routes
`middleware.ts` onlyfile lists public routes (`/`, `/api/webhook/stripe`) and
returns early for them — it never calls `auth.protect()`. Protection depends
entirely on each handler checking `auth()`, which S1 shows is not reliable.
`/admin` page is server-checked, but see S1 for its APIs.

### S8. Stripe webhook: not idempotent, fragile failure modes
`app/api/webhook/stripe/route.ts`:
- Duplicate `checkout.session.completed` deliveries → second `insert` hits
  the `unique` constraints and throws (no upsert, no event-id dedupe table).
- `invoice.payment_succeeded` update doesn't check rows affected.
- Invalid/missing `currentPeriodEnd` returns **400**, causing Stripe to retry
  a permanently-invalid event.
- `headers().get("Stripe-Signature") as string` hides a possible `null`.
- `console.log("Event type:", …)` and `JSON.stringify(error)` echoed in the
  400 body (info leak, unstructured logging).
- Replaced wholesale by Razorpay in Phase 2 (raw-body HMAC + `webhook_events`
  idempotency + `timingSafeEqual`).

### S9. Smaller security issues
- `refillHearts` (`action/user-progress.ts`) never calls `auth()` itself; it
  relies on `getUserProgress()` returning `null` → throw. Works today, breaks
  silently if `getUserProgress` semantics change. (Compare `reduceHearts`,
  which does check.)
- `createStripeUrl` dereferences `user.emailAddresses[0].emailAddress`
  unchecked (`action/user-subscription.ts:37` area) — crashes for users
  without an email on file.
- `db/drizzle.ts`, `lib/stripe.ts` use `process.env.X!` at module load: no
  validation, obscure crashes/misleading errors if env is missing; Stripe
  client is instantiated at import time.
- No rate limiting on any server action or API route (brute-force/DoS/abuse).
- `/buttons` (`app/buttons/page.tsx`) is a shipped dev-showcase route.
- `app/lesson/quiz.tsx:73,87,89` `console.log`s all challenges/options
  (incl. correct answers) in production browsers.
- Errors thrown from server actions surface raw messages to the client
  (`throw new Error("Course has no lessons")` etc.) — acceptable now, needs a
  consistent error contract (Phase 1).
- Leaderboard (`getTopTenUsers`) exposes every user's name/avatar/points to
  any signed-in user — fine for v1, note for privacy review in Phase 4.

**What is already OK (verified):** queries use the Drizzle query builder /
parameterized `eq()` — no `sql` templates, no string-concatenated SQL found;
no `dangerouslySetInnerHTML`, `eval`, or `: any` in app code; passwords and
sessions are fully delegated to Clerk (no credential handling in-repo);
React escapes rendered text by default.

---

## 4. OWASP checklist

OWASP Top 10 (2021) + supporting checks. Status: ❌ Fail · ⚠️ Partial · ✅ Pass.

| # | Category | Status | Evidence → fix phase |
|---|---|---|---|
| A01 | Broken Access Control | ❌ **Fail** | S1 (unawaited `getIsAdmin`, 25 handlers), S2 (unscoped update), S7 (no `auth.protect()`); mass-assignment on admin APIs. → Phase 1 (await + Clerk role/allowlist server-side, scoped `where`, zod schemas) |
| A02 | Cryptographic Failures | ❌ **Fail** | Secrets in git (§2). No password storage in-app (Clerk ✅); TLS to Neon/Clerk ✅. Future Razorpay HMAC must use `timingSafeEqual`. → rotate now; Phase 2 |
| A03 | Injection | ⚠️ Partial | SQL: ✅ parameterized Drizzle everywhere, no raw `sql`. But unvalidated JSON spread into inserts/updates (S3) is parameter pollution / mass assignment. → Phase 1 zod |
| A04 | Insecure Design | ❌ **Fail** | Client-decided correctness, farmable XP/hearts (S4); no transactions/races; no rate limits; destructive seeder (B7). → Phases 1–2 |
| A05 | Security Misconfiguration | ❌ **Fail** | Wildcard CORS (S6), zero security headers, `/buttons` debug route, `console.log` of answers, default `Create Next App` metadata, verbose webhook errors. → Phase 1 |
| A06 | Vulnerable/Outdated Components | ❌ **Fail** | `npm audit`: **48 vulns (4 critical, 32 high, 12 moderate)** — incl. `react-router` (transitive via react-admin), `shell-quote`, `yaml`, `postcss`, `qs`. `next@14.2.10` pinned old. → Phase 1 (`npm audit fix`, pin/upgrade policy in CI) |
| A07 | Identification & Authentication Failures | ⚠️ Partial | Clerk handles passwords/MFA/sessions ✅, but middleware never enforces auth (S7), admin allowlist parsing brittle (S5), no account lockout/rate-limit layer of our own. → Phase 1 |
| A08 | Software & Data Integrity Failures | ❌ **Fail** | No migrations (`db:push` only, no `drizzle/` folder), non-idempotent webhook (S8), non-transactional destructive seed, no unique constraint on `challenge_progress(userId, challengeId)`. → Phases 1–2 |
| A09 | Security Logging & Monitoring Failures | ❌ **Fail** | Only `console.log/error` (quiz, webhook, seed); no structured logs, no error tracking (Sentry), no audit trail for admin CRUD. → Phase 1 (pino + Sentry) |
| A10 | SSRF | ⚠️ Partial | No server-side fetch of user URLs found ✅. Admin-set `imageSrc`/`audioSrc` render via `next/image`/`<audio>`; no `remotePatterns` configured (external hosts blocked by default ✅) but values are unvalidated — restrict to local/`/…` or allowlisted hosts in Phase 1 zod schemas. |

Supporting checks (ASVS-style):

| Check | Status | Notes |
|---|---|---|
| Input validation (types, ranges, lengths) | ❌ | S3 — zero runtime validation |
| Output encoding / XSS | ✅ | No `dangerouslySetInnerHTML`; React escaping; `alt` text is data-driven |
| Authz on every object (IDOR) | ❌ | S1, S2; `refillHearts` implicit-only (S9) |
| Session management | ✅ (delegated) | Clerk cookies; `afterSignOutUrl` props are deprecated-era Clerk v5 API — verify on Clerk v6 in Phase 1 |
| Crypto (hashing/HMAC/passwords) | ⚠️ | Delegated to Clerk ✅; Stripe webhook signature via SDK ✅; Razorpay `timingSafeEqual` arrives Phase 2 |
| Error handling (no stack/data leaks) | ⚠️ | Webhook echoes serialized errors; actions throw raw messages; no global error boundary to normalize |
| Logging (no secrets/PII in logs) | ❌ | Quiz logs full challenge payloads; no redaction policy (matters for Phase 2: never log signatures/card data) |
| Business-logic abuse (limits, races) | ❌ | S4 farming/races; unlimited action calls |
| Data protection / privacy | ⚠️ | Leaderboard exposes names/avatars (S9); no export/delete/privacy pages yet → Phase 4 |
| HTTP security headers / CSP | ❌ | S6 — none present |
| Dependency hygiene | ❌ | A06; plus unused deps (D5) |
| File upload | ✅ n/a | No uploads in app |

---

## 5. Bugs (functional, beyond §3)

- **B1.** Hearts modal routes to `/store` (`components/modals/hearts-modal.tsx:19`)
  — that route does not exist (it's `/shop`). Clicking "Get unlimited hearts"
  with 0 hearts 404s.
- **B2.** Marketing footer language buttons (`app/(marketing)/footer.tsx`) are
  `Button`s with no links/actions — dead UI. Same pattern: unit banner
  "Continue" always links `/lesson` regardless of unit.
- **B3.** `LessonButton` locked lessons: `pointerEvents:none` blocks the mouse
  but the `<Link>` stays keyboard-focusable and `aria-disabled` is set on the
  link while a nested `<Button>` inside `<a>` is invalid interactive nesting.
  Non-current/non-completed lessons link to `/lesson` (the *active* lesson),
  so deep-linking a specific locked lesson is impossible/misleading.
- **B4.** Division by zero: `getLessonPercentage` and both lesson pages compute
  `completed / challenges.length * 100` with no zero guard → `NaN`% for an
  empty lesson (`LessonButton` patches over it with `Number.isNaN`, the
  server pages don't).
- **B5.** Seed data is wrong for 3 of 4 courses: `scripts/prod.ts` inserts the
  **same Spanish** vocabulary ("el hombre", `/es_man.mp3`, …) into Italian,
  French and Croatian courses. Also `"la nina"` (line 304) should be "la niña".
- **B6.** `npm run db:reset` is broken: `scripts/reset.ts` does not exist.
- **B7.** Seeder deletes all tables via concurrent `Promise.all([...deletes])`
  (FK ordering races), hard-codes course ids 1–4 (sequence collisions on
  re-seed), is not transactional/idempotent, and is named `prod.ts` while
  being wired as the default `db:seed`. A mid-seed failure leaves a
  half-populated DB.
- **B8.** `upsertUserProgress` overwrites `userName`/`userImageSrc` from Clerk
  on every course switch (stale-name clobbering is minor; the missing `WHERE`
  is S2, critical).
- **B9.** Stale/typo classes silently doing nothing: `storke-3`
  (`components/user-progress.tsx:50`), `text-line-700`
  (`app/(main)/leaderboard/page.tsx:59`), `justify-evenlt` and `-w-full`
  (`app/(marketing)/footer.tsx:7`), `min-[24px]` (`courses/card.tsx`).
- **B10.** `app/lesson/header.tsx` uses the `useExitModal` hook but has no
  `"use client"` — it only works because its parent (`quiz.tsx`) is a client
  boundary. Fragile implicit contract.
- **B11.** `Footer` "Practice again" uses `window.location.href` full reload
  (`app/lesson/footer.tsx:50`) instead of the router.
- **B12.** Filename inconsistency: `app/(marketing)/Header.tsx` (capital H)
  vs lowercase everywhere else — breaks on case-sensitive setups if imports
  drift; also `scripts/prod.ts` vs `db:reset` naming (B6).
- **B13.** `getUserSubscription` grace math: `stripeCurrentPeriodEnd?.getTime() + DAY`
  — if the timestamp were null this is `NaN > now === false` (fails closed,
  OK) but the expression's optionality is misleading; revisit with Razorpay
  entitlement helper + grace period in Phase 2.

## 6. Missing validation (summary)

No runtime validation library exists in the repo. DB constraints that are
also missing and should backstop validation:

- `challengeProgress`: no `unique(userId, challengeId)` — code assumes a
  single row (`findFirst`) but duplicates are insertable by races (S4).
- No `check` constraints: `hearts BETWEEN 0 AND MAX`, `points >= 0`,
  `order > 0`, non-empty `title/question/text`.
- `courses` has no code/slug uniqueness (needed for Phase 3's 27 languages).
- Admin API bodies (S3), route params (S3), server-action args (S3),
  webhook payloads beyond Stripe's SDK checks (S8).

## 7. N+1 / over-fetching & missing indexes

**Queries (`db/queries.ts`, all wrapped in React `cache()` — per-request only):**

- `getUnits` and `getCourseProgress` (called together on `/learn`) each fetch
  the **entire course tree** (units→lessons→challenges→this user's progress)
  and normalize in memory. Two near-identical heavy queries per `/learn`
  render; `getLesson` then calls `getCourseProgress` again (full tree) just
  to find the active lesson, and `getLessonPercentage` calls both. This is
  over-fetching that grows linearly with course size — with Phase 3's
  8 units × 5 lessons × 10 challenges × 27 courses it will not survive.
  Fix (Phase 1): targeted queries (first-incomplete-lesson via a bounded
  query, per-lesson completion counts via aggregation/`EXISTS`), plus
  `unstable_cache` + tags for course content.
- `getCourses` returns all rows unpaginated (fine at 4 courses, not at 27+).
- Admin `GET` handlers return unbounded `findMany()` with no
  pagination/sort/filter support that `ra-data-simple-rest` expects.
- Seed script is sequential N+1 inserts (357 lines of nested loops) — dev-only,
  but slow; the Phase 3 seeder must batch/transactionalize.

**Indexes: there are none** beyond PKs and `userSubscription` uniques
(`grep "index(" db/schema.ts` → 0). Missing, in priority order:

| Table.column | Why |
|---|---|
| `user_progress.points` (DESC) | Leaderboard `ORDER BY points DESC LIMIT 10` full sort (Phase 3/4 leagues) |
| `challenge_progress.user_id`, `.challenge_id` (+ unique pair) | Every progress lookup filters by user; join by challenge |
| `units.course_id`, `lessons.unit_id`, `challenges.lesson_id`, `challenge_options.challenge_id` | All tree queries filter/join on these FKs |
| `user_progress.active_course_id` | Course-progress joins |
| `user_subscription.user_id` | Already **unique** ✅ (serves as index) |

Note: production schema changes have been applied with `drizzle-kit push`
(`package.json`); there is no `drizzle/` migrations folder. Phase 1 must
generate a baseline migration so indexes can ship safely.

## 8. Dead code & hygiene

- `db/schema.ts:1-150` — an entire commented-out copy of the schema (with a
  `completed: boolean("correct")` bug in it) sits above the live schema.
  `lib/stripe.ts` and `drizzle.config.ts` have the same pattern (commented
  function / commented config). Constraint for all phases: no commented-out code.
- `app/lesson/quiz.tsx` — commented-out `console.log` blocks (lines 237-252),
  `eslint-disable` unused-var comments, 3 live `console.log`s.
- `app/lesson/page.tsx`, `app/(main)/learn/page.tsx` — commented props/examples.
- Unused dependencies: `@electric-sql/pglite`, `pg` (dev), and the npm
  `constants` package (v0.0.2 — a name-squatting-looking dep that shadows
  nothing here; the app's own `./constants.ts` is separate). `next-themes`
  is used only inside `components/ui/sonner.tsx` and has **no provider** in
  the tree, so `useTheme()` always falls back — the root layout hard-codes
  `theme="light"` instead.
- Loaded-but-unused font: Geist variables are defined in `app/layout.tsx`
  but `app/globals.css` sets `body { font-family: Arial … }` afterwards, so
  Geist is downloaded and ignored (and its variables fight the Tailwind
  theme tokens). Two competing `body` rules (plain CSS vars + `@media
  prefers-color-scheme` vs Tailwind `.dark` class) also conflict.
- `config/index.ts` site keywords include `"mysql"` (DB is Postgres) and
  credits/links point at a different repo (`sanidhyy/duolingo-clone`).
- `README.md` documents env vars the code doesn't read
  (`NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, …),
  claims streaks/gems that don't exist in the schema, says the repo "already
  has `.env` — replace values" (the root cause pattern of §2), and lists
  `scripts/seed.ts` (actual: `scripts/prod.ts`).
- `tailwind.config.ts` scans a non-existent `./pages/**`.
- Root metadata is still `Create Next App / Generated by create next app`
  (`app/layout.tsx:20-23`); no `metadataBase`, OG/Twitter cards, `robots`,
  `sitemap`, or web manifest anywhere.

## 9. Missing tests & quality gates

- **Zero tests**: no Vitest/Jest, no Playwright, no test files, no `test` script.
  Hearts/XP/streak-adjacent logic, webhook handling and admin auth (S1!) are
  exactly the code that needs tests and has none — a unit test awaiting
  `getIsAdmin`'s callers would have caught the critical bug.
- **No CI**: no GitHub Actions (lint/typecheck/test/build never enforced).
- **No formatting/git hooks**: no Prettier config, no Husky, no lint-staged —
  the codebase's indentation/quotes drift visibly file-to-file.
- `npm audit` failures (A06) are not gated anywhere.

## 10. Accessibility gaps (WCAG 2.1/2.2 AA target)

- **Interactive divs, not controls:** course cards (`courses/card.tsx:25`) and
  lesson option cards (`app/lesson/card.tsx:49`) are `<div onClick>` — not
  focusable, no `role`/keyboard activation (except the 1-9 shortcut keys in
  lessons, which themselves are undiscoverable and conflict with typing).
  Locked lesson buttons remain links (B3).
- **Icon-only actions without names:** lesson header close `X`
  (`app/lesson/header.tsx`), mobile menu trigger (`mobile-sidebar.tsx`) —
  clickable icons, no `aria-label`, not `<button>`s.
- **Status by color alone:** correct/wrong is green/rose text+border only;
  small shortcut chips are the only non-color cue. Color-blind users get no
  equivalent signal beyond the footer message.
- **Invalid nesting/list semantics:** `<Button>` inside `<Link>` in
  `LessonButton`; `<ul>` containing `<div>`s in shop/quests
  (`app/(main)/shop/items.tsx`, `components/quests.tsx`); heading order skips
  (`h1` in sidebar chrome, UnitBanner jumps to `h3`).
- **Contrast risks:** `text-neutral-400` small text on white, white text on
  `bg-green-500` buttons, `text-muted-foreground` at small sizes — needs
  audit against AA (4.5:1 normal text) in Phase 1.
- **Motion:** confetti + `animate-bounce` with no
  `prefers-reduced-motion` handling anywhere.
- **Focus:** custom button variants define `focus-visible` rings ✅, but
  cards, the `X` close, and sidebar links rely on browser defaults/polyfills;
  `Progress` exposes no accessible label/value text.
- **Images:** alt text is present in most spots ✅, but decorative/content
  intent is inconsistent (e.g. `alt={text}` on option images duplicates the
  adjacent text for screen readers; flags use course title as alt — fine —
  while `footer.tsx` language buttons rely on icon+text inside a dead button).

## 11. Performance / SEO / PWA notes

- `next/image` is used ✅ but `fill` images (`hero`, lesson `Card`) have no
  `sizes` → oversized downloads; no `remotePatterns` (fine/secure default).
  Geist font files ship while Arial is what actually renders (§8).
- Loading states are spinner-only `Loader`s, duplicated identically in 5
  `loading.tsx` files — no skeletons, and no `loading.tsx` at all for
  `app/lesson/[lessonId]`, `app/admin`, or marketing routes.
- No `error.tsx` / `not-found.tsx` / `global-error.tsx` anywhere: a DB or
  auth hiccup falls through to Next's default error page.
- SEO/PWA: default metadata (§8), no sitemap/robots/OG/manifest/service
  worker; `<html lang="en">` is hard-coded (Phase 3 i18n will need it dynamic).

## 12. Prioritized fix list

### P0 — before any other work (Phase 0/1, immediately)
1. **Rotate all committed secrets** (§2) — owner action, today.
2. **Purge `.env` from history + force-push** (§2 commands) — owner action.
3. Fix S1: `await getIsAdmin()` everywhere (or better: a single server-side
   `requireAdmin()` returning 401, used by every admin handler) + add
   `auth.protect()` in middleware for non-public routes.
4. Fix S2: add `.where(eq(userProgress.userId, userId))` to
   `upsertUserProgress` — and audit every other `.update()`/`.delete()` for a
   missing scope (the other three are correctly scoped).
5. Stop trusting the client for correctness (S4) **or** short-term: verify
   the submitted option server-side in the action before awarding points.

### P1 — Phase 1 (production hardening)
6. Typed env validation (`env.ts` + zod, fail build on missing/invalid);
   remove all `process.env.X!` module-load crashes.
7. Zod-validate **every** server-action input, API body (kill mass-assignment:
   pick fields explicitly), and route param; add DB check/unique constraints
   incl. `unique(challengeProgress.userId, challengeId)`.
8. Transactions + atomic increments for hearts/points/challenge completion.
9. Indexes from §7 via a generated baseline migration (`drizzle-kit generate`
   + `migrate`); drop `db:push` from the production path.
10. Security headers + CSP in `next.config.mjs`; remove wildcard CORS;
    rate limiting (Upstash or in-memory fallback) on actions/APIs.
11. Admin gating via Clerk role/allowlist checked server-side only (fix S5
    parsing with `split(",").map(trim)` + `Set`); never client-side.
12. `error.tsx`/`not-found.tsx`, skeleton loaders, pino logging (no secrets/
    answers), Sentry; `unstable_cache`+tags/React `cache` for course queries;
    rewrite `getUnits`/`getCourseProgress` as bounded queries (§7).
13. Vitest (hearts/XP/admin-auth/webhook fakes) + Playwright (sign-in, lesson,
    checkout test-mode) + GitHub Actions CI (lint, typecheck, test, build,
    `npm audit` gate) + Husky/lint-staged + Prettier.
14. SEO/PWA basics: real metadata + `metadataBase`, OG/Twitter, `sitemap.ts`,
    `robots.ts`, manifest; `next/font` actually applied; `sizes` on `fill`
    images; fix B1–B13 and the §8 dead code/deps; a11y pass per §10
    (real buttons, labels, focus, reduced-motion, contrast).

### P2 — Phase 2 (Razorpay)
15. Replace Stripe entirely: `config/plans.ts`, `scripts/razorpay-setup.ts`,
    subscriptions + orders flows, `/api/razorpay/verify` (HMAC +
    `timingSafeEqual`), `/api/razorpay/webhook` (raw body, idempotency via
    `webhook_events`), `payments`/`subscriptions`/`invoices` schema,
    billing page, dunning banner, admin-only refunds, `docs/PAYMENTS.md`,
    signature/webhook unit tests with fixtures. Webhook = source of truth for
    entitlements; client callback alone grants nothing.

### P3 — Phase 3 (content & i18n)
16. Course schema extensions (code/nativeName/script/direction/…),
    `content/<lang>/course.json` × 27 validated by zod, idempotent
    transactional seeder (`--lang=`), generation-to-JSON + validator scripts,
    TTS pipeline + `speechSynthesis` fallback, Beta/review workflow
    (`docs/CONTENT_REVIEW.md`), `next-intl` UI locales × 12, Noto fonts,
    RTL logical properties, `Intl` number/date/INR formatting.

### P4 — Phase 4 (features, in specified order)
17. Streaks (tz-aware, freeze/repair, reminders) → onboarding/placement →
    SM-2 practice → leagues + Vercel Cron → quests/rewards → achievements →
    friends/share OG → hearts regeneration → referrals → admin dashboard
    (builder, review queue, analytics, user search) → Resend email →
    PostHog analytics → account export/deletion + legal pages
    (privacy/terms/refund — required for Razorpay onboarding).

---

## 13. Phase summary (for the phase gate)

- **Changed in Phase 0:** this `AUDIT.md`; `.gitignore` (ignore `.env*`);
  `.env.example` added (placeholders only); `.env` untracked
  (`git rm --cached`, local file retained); OWASP Top-10 + ASVS checklist (§4).
- **Untested:** everything — there are no tests to run; lint/typecheck/build
  baselines above are the only automated signals, and they pass *despite*
  the critical logic flaws in §3.
- **Manual actions for the owner (blocking P0s):** rotate the five secrets in
  §2; purge `.env` from git history and force-push (commands in §2); confirm
  no unknown Clerk/Neon/Stripe usage since 2025-04-10; revoke the old Stripe
  keys entirely once Razorpay replaces them in Phase 2.
- **Next:** Phase 1 (hardening) starts only after this audit is reviewed,
  per the phase-gate instruction.

---

## 14. OWASP re-check after Phases 1–4 (addendum)

| # | Category | Before | After (evidence) |
|---|---|---|---|
| A01 | Broken access control | ❌ (S1/S2/S7) | ✅ `await getIsAdmin()` + Clerk allowlist/role in every admin handler; `auth.protect()` middleware; user updates scoped by `userId` |
| A02 | Crypto failures | ❌ secrets in git | ⚠️ code ✅ (env validation, no secrets logged, HMAC `timingSafeEqual`); **owner must rotate** (§2) |
| A03 | Injection | ⚠️ mass assignment | ✅ zod on every action/API/param; Drizzle parameterized queries; no raw SQL interpolation of user input |
| A04 | Insecure design | ❌ client-trusted XP | ✅ server verifies chosen option; practice-XP daily cap; atomic increments; rate limits |
| A05 | Misconfig | ❌ CORS/headers | ✅ strict CSP + HSTS/nosniff/frame/referrer/permissions headers; same-origin only; `/buttons` removed |
| A06 | Vulnerable components | ❌ 48 vulns | ⚠️ upgraded deps + CI audit gate; remaining transitive advisories tracked by `npm audit` in CI (Next 14 line) |
| A07 | Auth failures | ⚠️ no protect | ✅ Clerk `auth.protect()` + server allowlist parsing fix; rate limiting |
| A08 | Integrity failures | ❌ no migrations | ✅ generated Drizzle migration (`drizzle/`), unique constraints, idempotent Razorpay webhook (`webhook_events`) |
| A09 | Logging/monitoring | ❌ console only | ✅ pino structured logs w/ redaction, Sentry configs, no answer/signature logging |
| A10 | SSRF | ⚠️ unvalidated URLs | ✅ zod length/format limits on image/audio fields; no user-URL fetching server-side |

Remaining owner actions: rotate purged secrets (§2), set real Razorpay/Clerk/Resend/PostHog/Sentry keys, register webhook, native-speaker review of Beta content (`docs/CONTENT_REVIEW.md`).
