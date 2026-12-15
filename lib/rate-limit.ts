import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { env, isServiceConfigured, serviceEnv } from "@/lib/env";

/**
 * Rate limiting for public endpoints. Upstash Redis in production (shared
 * across serverless instances); an in-memory sliding window in local
 * development when Upstash isn't configured. Production refuses to boot
 * without Upstash (lib/env.ts), so the memory fallback never ships.
 */

export const policies = {
  /** Sign-in, sign-up and password reset requests per IP. */
  auth: { limit: 10, windowSeconds: 60 },
  search: { limit: 60, windowSeconds: 60 },
  contact: { limit: 3, windowSeconds: 600 },
  newsletter: { limit: 5, windowSeconds: 600 },
  /** "Email me when it is back" requests. */
  notify: { limit: 5, windowSeconds: 600 },
  discount: { limit: 10, windowSeconds: 60 },
  /** Stripe Checkout Sessions created per IP. */
  checkout: { limit: 10, windowSeconds: 600 },
  /** Success-page payment confirmations (polled every few seconds for up to 30). */
  confirm: { limit: 40, windowSeconds: 60 },
  /** Account changes (addresses, profile, reorder, wishlist, reviews) per signed-in user. */
  account: { limit: 30, windowSeconds: 60 },
  /** Admin mutations per staff member: generous for bulk work, a ceiling for runaway scripts. */
  admin: { limit: 120, windowSeconds: 60 },
  /** Anonymous storefront analytics beacons per IP. */
  events: { limit: 120, windowSeconds: 60 },
  /** Password changes and account deletion per user: each one checks a password. */
  sensitive: { limit: 5, windowSeconds: 600 },
  /** Team invitation emails (new and resent) per admin. */
  invite: { limit: 20, windowSeconds: 3600 },
  /** Command palette searches per staff member: one per pause in typing. */
  palette: { limit: 90, windowSeconds: 60 },
} as const;

export type Policy = keyof typeof policies;

export interface RateLimitResult {
  success: boolean;
  /** Seconds until the caller can try again. 0 when allowed. */
  retryAfter: number;
}

let redisClient: Redis | null | undefined;

/** The shared Redis client, or null when Upstash isn't configured (local development). */
export function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  if (isServiceConfigured("rateLimit")) {
    const { UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN } = serviceEnv("rateLimit");
    redisClient = new Redis({ url: UPSTASH_REDIS_REST_URL, token: UPSTASH_REDIS_REST_TOKEN });
  } else {
    if (env.NODE_ENV === "production") {
      console.warn("Upstash is not configured: rate limits fall back to per-instance memory.");
    }
    redisClient = null;
  }
  return redisClient;
}

const limiters = new Map<Policy, Ratelimit>();

function upstashLimiter(policy: Policy, redis: Redis): Ratelimit {
  let limiter = limiters.get(policy);
  if (!limiter) {
    const { limit, windowSeconds } = policies[policy];
    limiter = new Ratelimit({
      redis,
      prefix: `nc:rl:${policy}`,
      limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
      analytics: false,
    });
    limiters.set(policy, limiter);
  }
  return limiter;
}

/* In-memory fallback: a sliding log per key, good enough for one dev server. */
const memory = new Map<string, number[]>();

export function memoryLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  now = Date.now(),
): RateLimitResult {
  const windowStart = now - windowSeconds * 1000;
  const hits = (memory.get(key) ?? []).filter((time) => time > windowStart);
  if (hits.length >= limit) {
    memory.set(key, hits);
    const oldest = hits[0] ?? now;
    return {
      success: false,
      retryAfter: Math.max(1, Math.ceil((oldest + windowSeconds * 1000 - now) / 1000)),
    };
  }
  hits.push(now);
  memory.set(key, hits);
  return { success: true, retryAfter: 0 };
}

export async function rateLimit(policy: Policy, identifier: string): Promise<RateLimitResult> {
  const redis = getRedis();
  if (!redis) {
    const { limit, windowSeconds } = policies[policy];
    return memoryLimit(`${policy}:${identifier}`, limit, windowSeconds);
  }
  const result = await upstashLimiter(policy, redis).limit(identifier);
  return {
    success: result.success,
    retryAfter: result.success ? 0 : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
  };
}

/** Best-effort client IP from the proxy headers Vercel sets. */
export function clientIp(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function retryMessage(retryAfter: number): string {
  if (retryAfter < 60) return `Too many attempts. Try again in ${retryAfter} seconds.`;
  const minutes = Math.ceil(retryAfter / 60);
  return `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}
