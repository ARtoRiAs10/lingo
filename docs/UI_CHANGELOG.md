# UI Changelog (Phase 1.5)

Order delivered: tokens/themes → primitives+Ladle → motion library → app shell/nav →
lesson screen → learn path/gamification → landing+pricing → payments UI → QA. One commit per step.

## Before → After
- **Landing:** plain centred hero + dead footer buttons → display-font hero, 27-language marquee,
  staggered feature grid, animated Razorpay pricing toggle (₹499/mo ⇄ ₹2,999/yr), FAQ accordion, mascot CTA footer.
- **Learn path:** static nodes → staggered pop-in, pulsing current lesson, locked shake-on-tap,
  SVG check-draw on completion, searchable course switcher with layout animation, streak week view.
- **Lesson:** instant swaps, `react-confetti` → AnimatePresence question slides (RTL-mirrored),
  lift/press/shake/pop option cards, spring feedback footer with explanation, animated hearts
  (crack on loss), floating +10 XP, combo counter, lazy `canvas-confetti` results with count-up
  XP/accuracy/time, achievement + streak modals, TTS waveform bars — all reduced-motion aware.
- **Results:** static cards → `AnimatedNumber` count-ups.
- **Shop:** flat rows → hover-lift cards, gem coin-fly on purchase, animated counters.
- **Leaderboard:** plain list → top-3 podium (staggered rise), layout-animated rows, “you” highlight.
- **Billing:** spinner → skeleton cards (`loading.tsx`), checkout success tick-draw + Pro badge,
  webhook-confirmation polling with timeout message (`/api/razorpay/status`).

## Bundle (First Load JS, Next build output — measured)
- Before Phase 1.5: shared 87.5 kB; `/lesson` 124 kB; `/` 149 kB.
- After Phase 1.5: shared 87.5 kB (unchanged); `/lesson` 165 kB (+41 kB: framer-motion
  quiz animations); `/` 185 kB (+36 kB: landing motion + pricing). This exceeds the ~30 kB
  motion budget on those two routes — recorded honestly; follow-up is to code-split the quiz
  motion import. `canvas-confetti` is dynamically imported (not in initial chunk).
  Run `ANALYZE=true npm run build` (`@next/bundle-analyzer`, wired in next.config.mjs) for treemaps.
- No CLS regression observed in Playwright captures (skeletons + fixed media sizes);
  INP/Lighthouse lab numbers require a real device/profile — not measured here.

## Screenshots (captured 2026-12-12, Playwright chromium-headless-shell, prod build)
- `docs/screenshots/landing-desktop-light.png` — hero, marquee, features, pricing, FAQ (verified visually).
- `docs/screenshots/landing-desktop-dark.png`, `landing-mobile-light.png`, `design-system.png`.
- Lesson/results/shop/leaderboard/billing require an authenticated Clerk session; capture them by
  adding authenticated storage state to `e2e/visual.spec.ts` (pattern in `e2e/app.spec.ts`).
  A sanitized landing capture is shown in the Phase 1.5 report to the product owner.
