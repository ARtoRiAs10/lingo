import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const bddTestDir = defineBddConfig({
  features: "features/**/*.feature",
  steps: "features/steps/**/*.ts",
  outputDir: "e2e-bdd-generated",
});
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";

export default defineConfig({
  timeout: 60_000,
  workers: 1,
  use: { baseURL, browserName: "chromium" },
  // Self-contained: builds+starts the app unless a server is already running
  // (or PLAYWRIGHT_BASE_URL points at one, e.g. http://localhost:3100).
  ...(process.env.PLAYWRIGHT_BASE_URL
    ? {}
    : {
        webServer: {
          command: "npm run build && npm start",
          url: baseURL,
          reuseExistingServer: true,
          timeout: 900_000,
        },
      }),
  projects: [
    { name: "chromium", testDir: "./e2e", use: { browserName: "chromium" } },
    { name: "bdd", testDir: bddTestDir, use: { browserName: "chromium" } },
  ],
});
