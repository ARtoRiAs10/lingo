import "dotenv/config";
import { createBdd } from "playwright-bdd";
import { expect, test } from "@playwright/test";
import pg from "pg";

const { Given, When, Then } = createBdd();

type LessonChallenge = { challengeId: number; correctText: string };
let lessonId = 0;
let lessonChallenges: LessonChallenge[] = [];

Given("I am a signed-in learner with an active course", async ({ page }) => {
  const userIdEnv = process.env.E2E_TEST_USER_ID;
  const emailEnv = process.env.E2E_TEST_USER_EMAIL;
  test.skip(
    !(userIdEnv && emailEnv),
    "Run scripts/e2e-auth-setup.mjs create (see docs/TESTING.md)",
  );
  // Real UI sign-in (backend-minted session cookies are rejected by middleware handshake):
  await page.goto("/sign-in");
  await page.locator("#identifier-field").fill(emailEnv!);
  await page
    .getByRole("button", { name: /continue/i })
    .first()
    .click();
  const passwordField = page.locator("#password-field");
  await passwordField.waitFor({ timeout: 15_000 });
  await passwordField.fill(process.env.E2E_TEST_USER_PASSWORD ?? "E2ePassw0rd!23");
  await page
    .getByRole("button", { name: /continue/i })
    .first()
    .click();
  await page.waitForURL(/\/(learn|courses)/, { timeout: 20_000 });

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  try {
    const userId = process.env.E2E_TEST_USER_ID!;
    const course = await client.query<{ id: number }>(
      "select id from courses order by popularity_rank asc limit 1",
    );
    const courseId = course.rows[0].id;
    await client.query(
      `insert into user_progress (user_id, user_name, user_image_src, active_course_id, hearts, points, referral_code)
       values ($1, 'E2E Learner', '/mascot.svg', $2, 5, 0, $3)
       on conflict (user_id) do update set active_course_id = excluded.active_course_id, hearts = 5, points = 0, streak = 0`,
      [userId, courseId, `e2e${userId.slice(-6)}`],
    );
    await client.query("delete from challenge_progress where user_id = $1", [userId]);
    await client.query("delete from srs_progress where user_id = $1", [userId]);
    const firstLesson = await client.query<{ id: number }>(
      'select l.id from lessons l join units u on u.id = l.unit_id where u.course_id = $1 order by u."order" asc, l."order" asc limit 1',
      [courseId],
    );
    lessonId = firstLesson.rows[0].id;
    const rows = await client.query<{ challenge_id: number; text: string }>(
      `select c.id as challenge_id, o.text from challenges c join challenge_options o on o.challenge_id = c.id
       where c.lesson_id = $1 and o.correct = true order by c."order" asc`,
      [lessonId],
    );
    lessonChallenges = rows.rows.map((r) => ({ challengeId: r.challenge_id, correctText: r.text }));
  } finally {
    await client.end();
  }
});

When("I open the learn page", async ({ page }) => {
  await page.goto("/learn");
});

Then("I should see the learning path", async ({ page }) => {
  await expect(page.locator("body")).toContainText(/Unit 1/);
});

When("I open the first lesson", async ({ page }) => {
  await page.goto(`/lesson/${lessonId}`);
  await expect(page.getByRole("button", { name: /check/i })).toBeVisible({ timeout: 15_000 });
});

When("I answer every challenge correctly", async ({ page }) => {
  for (let i = 0; i < lessonChallenges.length; i++) {
    const { correctText } = lessonChallenges[i];
    await page.getByText(correctText, { exact: true }).first().click();
    await page.getByRole("button", { name: /^check$/i }).click();
    await expect(page.getByText(/nicely done/i)).toBeVisible({ timeout: 15_000 });
    // Dismiss streak/achievement celebration modals if they appeared.
    for (let d = 0; d < 3; d++) {
      const dismiss = page.getByRole("button", { name: /keep going|continue/i }).first();
      if (await dismiss.isVisible().catch(() => false))
        await dismiss.click().catch(() => undefined);
      else break;
    }
    const isLast = i === lessonChallenges.length - 1;
    if (!isLast) await page.getByRole("button", { name: /^next$/i }).click();
  }
});

Then("I should see the lesson completion celebration", async ({ page }) => {
  await page.getByRole("button", { name: /next/i }).click();
  await expect(page.locator("body")).toContainText(/completed the lesson/i);
  await expect(page.locator("body")).toContainText(/Total XP/i);
});
