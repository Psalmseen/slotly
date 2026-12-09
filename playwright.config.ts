import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

import { APP_URL, CRON_SECRET, e2eDatabaseUrl } from "./e2e/settings";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  testDir: "e2e",
  // The tests share one database, and one of them resets it.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: APP_URL, timezoneId: "Europe/London", trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      // Locally this drives the installed Chrome; CI downloads Playwright's Chromium.
      use: { ...devices["Desktop Chrome"], channel: process.env.CI ? undefined : "chrome" },
    },
  ],
  // Run `npm run build` first.
  webServer: {
    command: "tsx e2e/prepare.ts && next start -p 3200",
    url: `${APP_URL}/api/health`,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: e2eDatabaseUrl(),
      BETTER_AUTH_URL: APP_URL,
      DEMO_MODE: "true",
      RATE_LIMIT: "off",
      SEED_PASSWORD: randomUUID(),
      CRON_SECRET,
      // Never send real email from tests.
      RESEND_API_KEY: "",
      SMTP_URL: process.env.SMTP_URL ?? "smtp://localhost:1035",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
    },
  },
});
