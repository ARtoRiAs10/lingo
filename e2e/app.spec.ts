import { test, expect } from "@playwright/test";
test("marketing page loads and protected lesson redirects to sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Lingo/i);
  await page.goto("/learn");
  // Clerk auth.protect redirects unauthenticated users to sign-in (hosted or modal route)
  await expect(page).not.toHaveURL(/\/learn$/);
});
test("billing page is protected", async ({ page }) => {
  await page.goto("/billing");
  await expect(page).not.toHaveURL(/\/billing$/);
});
