import { test, expect } from "@playwright/test";
// Visual captures (light/dark × mobile/desktop). Run: npx playwright install chromium && npx playwright test e2e/visual.spec.ts
// Screenshots are written to docs/screenshots/ for UI_CHANGELOG review; baselines via toHaveScreenshot on --update-snapshots.

// Scroll through the page so whileInView reveals fire before capture (fullPage alone skips them).
async function scrollThrough(page: import("@playwright/test").Page) {
  await page.evaluate(async () => {
    const step = () => new Promise<void>((r) => setTimeout(r, 120));
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await step(); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
}

test("landing screenshots", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Lingo/i);
  await scrollThrough(page);
  await page.screenshot({ path: "docs/screenshots/landing-desktop-light.png", fullPage: true });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await scrollThrough(page);
  await page.screenshot({ path: "docs/screenshots/landing-desktop-dark.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await scrollThrough(page);
  await page.screenshot({ path: "docs/screenshots/landing-mobile-light.png", fullPage: true });
});
test("design system screenshots", async ({ page }) => {
  await page.goto("/design-system");
  await scrollThrough(page);
  await page.screenshot({ path: "docs/screenshots/design-system.png", fullPage: true });
});
