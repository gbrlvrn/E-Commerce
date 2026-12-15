import "server-only";

import Stripe from "stripe";

import { env, serviceEnv } from "@/lib/env";

/**
 * Where the end-to-end tests point Stripe: a small fake of the endpoints the
 * store calls (e2e/support/fake-stripe.ts), so checkout runs in CI with no
 * Stripe account. Honoured only with a test-mode key and never on a Vercel
 * production deployment, so a live key always talks to Stripe itself.
 */
function testApiOverride(secretKey: string): Pick<Stripe.StripeConfig, "host" | "port" | "protocol"> {
  const base = process.env.STRIPE_API_BASE;
  if (!base || !secretKey.startsWith("sk_test_") || env.VERCEL_ENV === "production") return {};
  const url = new URL(base);
  return {
    host: url.hostname,
    port: Number(url.port || (url.protocol === "https:" ? 443 : 80)),
    protocol: url.protocol === "https:" ? "https" : "http",
  };
}

/**
 * One Stripe client per server instance, created on first use so pages that
 * never touch payments don't need the keys. The API version is the one this
 * SDK release is pinned to, so types and responses always match.
 */
let client: Stripe | null = null;

export function getStripe(): Stripe {
  const { STRIPE_SECRET_KEY } = serviceEnv("stripe");
  client ??= new Stripe(STRIPE_SECRET_KEY, {
    appInfo: { name: "Nord & Clay" },
    maxNetworkRetries: 2,
    ...testApiOverride(STRIPE_SECRET_KEY),
  });
  return client;
}

export type { Stripe };
