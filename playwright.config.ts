import { defineConfig, devices } from "@playwright/test";

import {
  baseURL,
  E2E_PORT,
  e2eDatabaseUrl,
  FAKE_STRIPE_PORT,
  STRIPE_TEST_SECRET_KEY,
  STRIPE_TEST_WEBHOOK_SECRET,
} from "./e2e/support/env";

try {
  process.loadEnvFile(".env.local");
} catch {
  // CI: everything comes from the environment.
}

const isCI = Boolean(process.env.CI);

/**
 * End-to-end tests against a production build (`pnpm build` first), on its
 * own port and its own freshly seeded database, with Stripe replaced by a
 * local fake. Locally it runs in the installed Chrome, so nothing is
 * downloaded; CI installs Playwright's Chromium.
 */
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/support/global-setup.ts",
  fullyParallel: false,
  // The tests share one database, and some change it (orders, products).
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
    ...(isCI ? {} : { channel: "chrome" }),
  },
  webServer: [
    {
      command: "node e2e/support/fake-stripe.ts",
      port: FAKE_STRIPE_PORT,
      reuseExistingServer: false,
      env: { FAKE_STRIPE_PORT: String(FAKE_STRIPE_PORT) },
    },
    {
      command: `pnpm start -p ${E2E_PORT}`,
      port: E2E_PORT,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        DATABASE_URL: e2eDatabaseUrl(),
        NEXT_PUBLIC_SITE_URL: baseURL,
        BETTER_AUTH_URL: baseURL,
        BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "e2e-only-secret-that-signs-nothing-real-000",
        STRIPE_SECRET_KEY: STRIPE_TEST_SECRET_KEY,
        STRIPE_WEBHOOK_SECRET: STRIPE_TEST_WEBHOOK_SECRET,
        STRIPE_API_BASE: `http://localhost:${FAKE_STRIPE_PORT}`,
        // Real services stay off, whatever .env.local holds.
        RESEND_API_KEY: "",
        UPSTASH_REDIS_REST_URL: "",
        UPSTASH_REDIS_REST_TOKEN: "",
        BLOB_READ_WRITE_TOKEN: "",
        GOOGLE_CLIENT_ID: "",
        GOOGLE_CLIENT_SECRET: "",
      },
    },
  ],
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "e2e", dependencies: ["setup"], testMatch: /\.spec\.ts$/ },
    // README screenshots, run on their own with `pnpm screenshots`; `pnpm test:e2e` leaves them out.
    { name: "screenshots", dependencies: ["setup"], testMatch: /screenshots\.capture\.ts/ },
  ],
});
