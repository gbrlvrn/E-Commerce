"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";

import { db, type Transaction } from "@/db/client";
import { inventoryAdjustments, products, variants } from "@/db/schema";
import { fail, ok, pathErrorsFrom, type Result } from "@/lib/result";
import {
  type AdjustFormValues,
  applyAdjustment,
  bulkAdjustSchema,
  adjustStockSchema,
  MAX_STOCK,
  thresholdSchema,
} from "@/lib/validations/inventory";

import { notifyBackInStockQuietly } from "../../catalog/back-in-stock";
import { catalogTags } from "../../catalog/cache";
import { recordAudit } from "../audit";
import { adminActor } from "../guard";

/** Stock shows on the storefront ("Only 3 left", sold out) and on the admin dashboard. */
function refresh(slugs: Iterable<string>) {
  revalidateTag(catalogTags.catalog, "max");
  for (const slug of new Set(slugs)) revalidateTag(catalogTags.product(slug), "max");
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
}

/** Field errors keyed for the adjust form ("quantity", "reason", ...). */
function formErrors(issues: readonly { path: readonly PropertyKey[]; message: string }[]) {
  const errors = pathErrorsFrom(issues);
  return Object.fromEntries(
    Object.entries(errors).map(([path, messages]) => [path.replace(/^adjustment\./, ""), messages]),
  );
}

async function lockVariants(tx: Transaction, ids: string[]) {
  return tx
    .select({ id: variants.id, sku: variants.sku, stock: variants.stock, slug: products.slug })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(inArray(variants.id, ids))
    .for("update", { of: variants });
}

/** One variant, from the stock popover. */
export async function adjustStock(input: {
  variantId: string;
  expectedStock: number;
  adjustment: AdjustFormValues;
}): Promise<Result<{ stock: number }>> {
  const actor = await adminActor("inventory:adjust");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = adjustStockSchema.safeParse(input);
  if (!parsed.success) return fail("Check the highlighted fields.", formErrors(parsed.error.issues));
  const { variantId, expectedStock, adjustment } = parsed.data;

  const outcome = await db.transaction(async (tx) => {
    const [variant] = await lockVariants(tx, [variantId]);
    if (!variant) return { error: "This variant no longer exists." };
    if (variant.stock !== expectedStock) {
      return {
        error: `Stock changed from ${expectedStock} to ${variant.stock} since you opened this (probably an order). Check the new count and try again.`,
      };
    }
    const next = applyAdjustment(variant.stock, adjustment.mode, adjustment.quantity);
    if (next < 0)
      return { error: `Only ${variant.stock} in stock: you can remove at most ${variant.stock}.` };
    if (next > MAX_STOCK) return { error: `Stock can’t be more than ${MAX_STOCK.toLocaleString("en")}.` };
    if (next === variant.stock) return { error: "That leaves the stock unchanged." };

    await tx.update(variants).set({ stock: next }).where(eq(variants.id, variantId));
    await tx.insert(inventoryAdjustments).values({
      variantId,
      delta: next - variant.stock,
      stockAfter: next,
      reason: adjustment.reason,
      note: adjustment.note,
      actorId: actor.user.id,
    });
    await recordAudit(tx, actor.user, [
      {
        action: "inventory.adjusted",
        entityType: "inventory",
        entityId: variant.sku,
        before: { stock: variant.stock },
        after: { stock: next, reason: adjustment.reason, note: adjustment.note },
      },
    ]);
    if (next > variant.stock) after(() => notifyBackInStockQuietly([variantId]));
    return { stock: next, slug: variant.slug };
  });
  if (outcome.error !== undefined) return fail(outcome.error);
  refresh([outcome.slug]);
  return ok({ stock: outcome.stock });
}

/** Several variants at once, from the table's bulk action. All or nothing. */
export async function bulkAdjustStock(input: {
  variantIds: string[];
  adjustment: AdjustFormValues;
}): Promise<Result<{ changed: number }>> {
  const actor = await adminActor("inventory:adjust");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = bulkAdjustSchema.safeParse(input);
  if (!parsed.success) {
    const root = parsed.error.issues.find((issue) => issue.path[0] === "variantIds");
    return fail(root?.message ?? "Check the highlighted fields.", formErrors(parsed.error.issues));
  }
  const { variantIds, adjustment } = parsed.data;

  const outcome = await db.transaction(async (tx) => {
    const rows = await lockVariants(tx, variantIds);
    const planned = rows.map((row) => ({
      ...row,
      next: applyAdjustment(row.stock, adjustment.mode, adjustment.quantity),
    }));
    const negative = planned.filter((row) => row.next < 0);
    if (negative.length > 0) {
      const named = negative
        .slice(0, 3)
        .map((row) => `${row.sku} (${row.stock})`)
        .join(", ");
      const more = negative.length > 3 ? ` and ${negative.length - 3} more` : "";
      return {
        error: `Not enough stock to remove ${adjustment.quantity} from ${named}${more}. Nothing was changed.`,
      };
    }
    if (planned.some((row) => row.next > MAX_STOCK)) {
      return { error: `Stock can’t be more than ${MAX_STOCK.toLocaleString("en")}. Nothing was changed.` };
    }
    const changed = planned.filter((row) => row.next !== row.stock);
    for (const row of changed) {
      await tx.update(variants).set({ stock: row.next }).where(eq(variants.id, row.id));
    }
    if (changed.length > 0) {
      await tx.insert(inventoryAdjustments).values(
        changed.map((row) => ({
          variantId: row.id,
          delta: row.next - row.stock,
          stockAfter: row.next,
          reason: adjustment.reason,
          note: adjustment.note,
          actorId: actor.user.id,
        })),
      );
      await recordAudit(
        tx,
        actor.user,
        changed.map((row) => ({
          action: "inventory.adjusted",
          entityType: "inventory" as const,
          entityId: row.sku,
          before: { stock: row.stock },
          after: { stock: row.next, reason: adjustment.reason, note: adjustment.note, bulk: true },
        })),
      );
    }
    const raised = changed.filter((row) => row.next > row.stock).map((row) => row.id);
    if (raised.length > 0) after(() => notifyBackInStockQuietly(raised));
    return { changed };
  });
  if (outcome.error !== undefined) return fail(outcome.error);
  refresh(outcome.changed.map((row) => row.slug));
  return ok({ changed: outcome.changed.length });
}

/** The level at which a variant counts as low stock (dashboard, filters, "Only N left"). */
export async function setLowStockThreshold(input: {
  variantId: string;
  threshold: string;
}): Promise<Result<{ threshold: number }, "threshold">> {
  const actor = await adminActor("inventory:adjust");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = thresholdSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Check the alert level.", { threshold: parsed.error.issues.map((issue) => issue.message) });
  }
  const { variantId, threshold } = parsed.data;

  const outcome = await db.transaction(async (tx) => {
    const [variant] = await tx
      .select({ sku: variants.sku, threshold: variants.lowStockThreshold, slug: products.slug })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(eq(variants.id, variantId))
      .for("update", { of: variants });
    if (!variant) return { error: "This variant no longer exists." };
    if (variant.threshold === threshold) return { slug: variant.slug };
    await tx.update(variants).set({ lowStockThreshold: threshold }).where(eq(variants.id, variantId));
    await recordAudit(tx, actor.user, [
      {
        action: "variant.threshold_changed",
        entityType: "variant",
        entityId: variant.sku,
        before: { lowStockThreshold: variant.threshold },
        after: { lowStockThreshold: threshold },
      },
    ]);
    return { slug: variant.slug };
  });
  if (outcome.error !== undefined) return fail(outcome.error);
  refresh([outcome.slug]);
  return ok({ threshold });
}
