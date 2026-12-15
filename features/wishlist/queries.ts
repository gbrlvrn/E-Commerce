import "server-only";

import { desc, eq } from "drizzle-orm";

import { db } from "@/db/client";
import { wishlistItems } from "@/db/schema";

import { getCatalog } from "../catalog/queries";
import type { CatalogProduct } from "../catalog/types";

/** A customer's saved product ids, newest first. */
export async function getWishlistIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ productId: wishlistItems.productId })
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, userId))
    .orderBy(desc(wishlistItems.createdAt));
  return rows.map((row) => row.productId);
}

/**
 * Saved products from the cached catalog snapshot, in wishlist order. Pieces
 * that were unpublished since are skipped rather than shown broken.
 */
export async function wishlistProductsFor(ids: readonly string[]): Promise<CatalogProduct[]> {
  if (ids.length === 0) return [];
  const byId = new Map((await getCatalog()).map((product) => [product.id, product]));
  return ids.flatMap((id) => {
    const product = byId.get(id);
    return product ? [product] : [];
  });
}
