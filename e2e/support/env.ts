/**
 * Fixed values for the end-to-end run. None of them is a real secret: the
 * Stripe values only ever reach the fake Stripe server in this folder, and the
 * database is a throwaway one the run creates and seeds.
 */
export const E2E_PORT = 3200;
export const FAKE_STRIPE_PORT = 12_111;
export const baseURL = `http://localhost:${E2E_PORT}`;

export const STRIPE_TEST_SECRET_KEY = "sk_test_e2e_fake_stripe_never_leaves_this_machine";
export const STRIPE_TEST_WEBHOOK_SECRET = "whsec_e2e_signs_fake_events_only";

/** The E2E database: same server as DATABASE_URL, its own database name. */
export function e2eDatabaseUrl(): string {
  const source = process.env.DATABASE_URL ?? "postgresql://nordclay:nordclay@localhost:5432/nordclay";
  const url = new URL(source);
  url.pathname = "/nordclay_e2e";
  return url.toString();
}
