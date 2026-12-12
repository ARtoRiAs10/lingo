import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("landing has no critical axe violations", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const critical = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(critical).toEqual([]);
});
test("keyboard focus is visible on landing CTA", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus-visible")).toBeTruthy();
});
