import "server-only";

import { and, eq, gt, inArray, isNull, lt, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { products, stockNotifications, variants } from "@/db/schema";
import { backInStockEmail } from "@/lib/email/messages";
import { sendEmail } from "@/lib/email/send";
import { env } from "@/lib/env";

/** A failing address is retried by the daily cron, but not forever. */
export const MAX_NOTIFY_ATTEMPTS = 3;
/** One run sends at most this many, so a big restock can't run past a function's time limit; the cron picks up the rest. */
const BATCH_SIZE = 100;

export interface NotifyOutcome {
  sent: number;
  failed: number;
}

/**
 * Emails everyone waiting on a variant that is in stock again.
 *
 * Requests are only accepted while a variant is sold out, so "pending and now
 * in stock" is exactly "it came back". Pass the variants a restock touched to
 * check just those (run in after() once the transaction has committed), or
 * nothing to sweep every variant (the daily cron).
 *
 * Each row is claimed by setting notified_at before sending, with SKIP LOCKED,
 * so a cron run and a restock running at once never email the same person
 * twice. A failed send clears notified_at again for the next run.
 */
export async function notifyBackInStock(variantIds?: readonly string[]): Promise<NotifyOutcome> {
  if (variantIds && variantIds.length === 0) return { sent: 0, failed: 0 };

  const claimable = db
    .select({ id: stockNotifications.id })
    .from(stockNotifications)
    .innerJoin(variants, eq(variants.id, stockNotifications.variantId))
    .innerJoin(products, eq(products.id, variants.productId))
    .where(
      and(
        isNull(stockNotifications.notifiedAt),
        lt(stockNotifications.attempts, MAX_NOTIFY_ATTEMPTS),
        gt(variants.stock, 0),
        isNull(variants.deletedAt),
        eq(products.status, "PUBLISHED"),
        isNull(products.deletedAt),
        variantIds ? inArray(stockNotifications.variantId, [...variantIds]) : undefined,
      ),
    )
    .orderBy(stockNotifications.createdAt)
    .limit(BATCH_SIZE)
    .for("update", { of: stockNotifications, skipLocked: true });

  const claimed = await db
    .update(stockNotifications)
    .set({ notifiedAt: new Date(), attempts: sql`${stockNotifications.attempts} + 1` })
    .where(inArray(stockNotifications.id, claimable))
    .returning({
      id: stockNotifications.id,
      email: stockNotifications.email,
      variantId: stockNotifications.variantId,
    });
  if (claimed.length === 0) return { sent: 0, failed: 0 };

  const details = await db
    .select({ id: variants.id, title: variants.title, productName: products.name, slug: products.slug })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(
      inArray(
        variants.id,
        claimed.map((row) => row.variantId),
      ),
    );
  const byVariant = new Map(details.map((row) => [row.id, row]));

  const results = await Promise.allSettled(
    claimed.map(async (row) => {
      const variant = byVariant.get(row.variantId);
      if (!variant) throw new Error(`Variant ${row.variantId} disappeared before sending`);
      const message = await backInStockEmail({
        productName: variant.productName,
        variantTitle: variant.title,
        url: new URL(`/products/${variant.slug}`, env.NEXT_PUBLIC_SITE_URL).toString(),
      });
      await sendEmail({ to: row.email, ...message });
    }),
  );

  const failedIds = claimed.filter((_, index) => results[index]?.status === "rejected").map((row) => row.id);
  if (failedIds.length > 0) {
    for (const result of results) {
      if (result.status === "rejected") console.error("[back-in-stock] send failed", result.reason);
    }
    await db
      .update(stockNotifications)
      .set({ notifiedAt: null })
      .where(inArray(stockNotifications.id, failedIds));
  }
  return { sent: claimed.length - failedIds.length, failed: failedIds.length };
}

/** For after(): never lets a notification problem surface in the request that restocked. */
export async function notifyBackInStockQuietly(variantIds: readonly string[]): Promise<void> {
  try {
    await notifyBackInStock(variantIds);
  } catch (error) {
    console.error("[back-in-stock] run failed; the daily cron will retry", error);
  }
}
