import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";

const { Given, When, Then } = createBdd();

Given("I am on the home page", async ({ page }) => {
  await page.goto("/");
});

Given("I am signed out", async ({ page }) => {
  await page.context().clearCookies();
  await page.goto("/");
});

When("I visit {string}", async ({ page }, path: string) => {
  await page.goto(path);
});

When("I click the {string} pricing toggle", async ({ page }, label: string) => {
  await page.getByRole("button", { name: label }).click();
});

When("I expand the FAQ {string}", async ({ page }, question: string) => {
  await page.getByText(question).click();
});

Then("I should see {string}", async ({ page }, text: string) => {
  await expect(page.locator("body")).toContainText(text);
});

Then("the price should show {string}", async ({ page }, price: string) => {
  await expect(page.locator("body")).toContainText(price);
});

Then("I should be redirected to the sign-in page", async ({ page }) => {
  await expect(page).toHaveURL(/\/sign-in/);
});

Then("I should see the sign-in form", async ({ page }) => {
  await expect(
    page
      .locator('#identifier-field, #emailAddress, input[name="identifier"], input[type="email"]')
      .first(),
  ).toBeVisible({ timeout: 15_000 });
});

Then("I should see the sign-up form", async ({ page }) => {
  await expect(page.locator("input").first()).toBeVisible({ timeout: 15_000 });
});

When("I open the {string} tab", async ({ page }, label: string) => {
  await page.getByRole("tab", { name: label }).click();
});
