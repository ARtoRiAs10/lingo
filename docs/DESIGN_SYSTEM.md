# Design System (Phase 1.5)

## Tokens (`app/globals.css` → `tailwind.config.ts`)
CSS variables are the source of truth; Tailwind maps them to utilities.
- **Colour:** `--brand --success --warning --danger --xp --gem --heart --streak`
  (+ shadcn `--background/foreground/card/...`), each with `-foreground`.
  Light values chosen for WCAG AA on white (white text on brand/success/danger);
  `.dark` variants lift lightness for AA on dark surfaces. Never hard-code hex in
  components — use `bg-brand text-xp border-heart bg-streak/15` etc.
- **Elevation:** `--shadow-1..5` → `shadow-1 … shadow-5`.
- **Radii:** `--radius-sm/md/lg/xl`. **z-index:** `z-nav(40) header(50) overlay(60) modal(70) toast(80)`.
- **Motion:** `--ease-snappy/--ease-soft`; durations `duration-fast(150) base(250) slow(400)`.
- **Type:** Sora (display, `--font-display`) + Noto Sans (text, `--font-noto-sans`) via
  `next/font/google`; other scripts fall back to system Noto stacks in `--font-sans`.
  Fluid root sizing + `.text-display/.text-title` clamps; `tabular-nums` for XP/gems/prices.
- **Themes:** `next-themes` (`components/theme-provider.tsx`), `attribute="class"`,
  `defaultTheme="system"`, no-flash script; toggle in sidebar (`ThemeToggle`).

## Primitives (`components/ui`)
Button (variants incl. chunky brand, `loading` state, 3D press), Card, Badge
(brand/xp/gem/heart/streak…), Progress (brand + shine), Dialog/Sheet, Tabs,
Tooltip, Toast (sonner, theme-aware), Skeleton, Avatar, EmptyState, Input, Select.
Stories: Ladle (`stories/primitives.stories.tsx`, `npx ladle serve`) and the
in-app gallery at `/design-system`. Mascot states: `components/mascot.tsx`
(idle/happy/sad/celebrating). Icons: lucide only — no emoji icons.

## Motion (`lib/motion/`)
- `tokens.ts` durations/springs (`snappy|gentle|bouncy`), `variants.ts`
  (fadeIn/fadeUp/scaleIn/popIn/shake/stagger/listItem/slideInFromRight + `dirX()` RTL mirroring).
- `components.tsx`: `MotionProvider` = `LazyMotion(domAnimation)` + `MotionConfig reducedMotion="user"`;
  helpers `Reveal/Stagger/StaggerItem/PageTransition/AnimatedNumber/Pressable/FloatingReward`.
- Rules: animate **transform/opacity only** (layout/layoutId for size), interactions
  100–200ms, transitions 250–400ms, nothing decorative >600ms, reduced-motion disables
  movement/confetti/parallax, server components stay server (motion in small client wrappers),
  keyed `app/template.tsx` page transitions.

## Adding an animated component
1. Wrap the interactive island in `"use client"`; keep data fetching in the parent server component.
2. Import `m` from `framer-motion` (inside `MotionProvider`) or helpers from `@/lib/motion/components`.
3. Use tokens/variants above; for direction, use `dirX()`; verify keyboard focus + reduced motion.
4. Add a Ladle story + check `/design-system` in light/dark.

## Responsive
Mobile-first: bottom tab bar (`components/bottom-nav.tsx`, safe-area insets, 44px+ targets),
collapsed icon sidebar at `md`, full sidebar + 3-column content at `lg+`. Verified breakpoints
360/390/768/1024/1440/1920 via Playwright viewport captures (`e2e/visual.spec.ts`); lesson text
uses `.script-content` (line-height 1.9) so CJK/Indic/Arabic glyphs never clip.
