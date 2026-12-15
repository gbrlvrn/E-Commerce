"use server";

import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { db } from "@/db/client";
import { newsletterSubscribers, products, stockNotifications, variants } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { clientIp, rateLimit, retryMessage } from "@/lib/rate-limit";
import { fail, ok, type Result } from "@/lib/result";
import {
  type NewsletterInput,
  newsletterSchema,
  type StockNotificationInput,
  stockNotificationSchema,
} from "@/lib/validations/catalog";

function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}

/**
 * Saves an "email me when it's back" request for a sold-out variant. Public:
 * guests can ask too. Repeat requests for the same email are accepted silently,
 * so the form can't reveal who already asked.
 */
export async function requestStockNotification(
  input: StockNotificationInput,
): Promise<Result<{ email: string }, "email" | "variantId">> {
  const parsed = stockNotificationSchema.safeParse(input);
  if (!parsed.success) return fail("Check the highlighted field.", fieldErrors(parsed.error));
  // A filled honeypot means a bot. Pretend it worked so it learns nothing.
  if (parsed.data.website) return ok({ email: parsed.data.email });

  const limit = await rateLimit("notify", clientIp(await headers()));
  if (!limit.success) return fail(retryMessage(limit.retryAfter));

  const [variant] = await db
    .select({ id: variants.id, stock: variants.stock })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(
      and(
        eq(variants.id, parsed.data.variantId),
        isNull(variants.deletedAt),
        eq(products.status, "PUBLISHED"),
        isNull(products.deletedAt),
      ),
    );
  if (!variant) return fail("That option is no longer available.");
  if (variant.stock > 0)
    return fail("Good news: this is back in stock. Refresh the page to add it to your cart.");

  const user = await getCurrentUser();
  await db
    .insert(stockNotifications)
    .values({ variantId: variant.id, email: parsed.data.email, userId: user?.id ?? null })
    .onConflictDoNothing();

  return ok({ email: parsed.data.email });
}

export async function subscribeToNewsletter(
  input: NewsletterInput,
  source: "home" | "footer",
): Promise<Result<{ email: string }, "email">> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) return fail("Check your email address.", fieldErrors(parsed.error));
  if (parsed.data.website) return ok({ email: parsed.data.email });

  const limit = await rateLimit("newsletter", clientIp(await headers()));
  if (!limit.success) return fail(retryMessage(limit.retryAfter));

  // Re-subscribing clears an earlier unsubscribe. Same answer either way, so the form doesn't reveal who's on the list.
  await db
    .insert(newsletterSubscribers)
    .values({ email: parsed.data.email, source })
    .onConflictDoUpdate({ target: newsletterSubscribers.email, set: { unsubscribedAt: null } });

  return ok({ email: parsed.data.email });
}
