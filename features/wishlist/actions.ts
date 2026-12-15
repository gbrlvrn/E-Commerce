"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { db } from "@/db/client";
import { products, wishlistItems } from "@/db/schema";
import { clientIp, rateLimit, retryMessage } from "@/lib/rate-limit";
import { fail, ok, type Result } from "@/lib/result";

import { accountActor } from "../account/guard";
import type { CatalogProduct } from "../catalog/types";
import { MAX_WISHLIST } from "./guest";
import { getWishlistIds, wishlistProductsFor } from "./queries";

const productIdSchema = z.uuid();
const idsSchema = z.array(z.uuid()).max(MAX_WISHLIST);

/** Only published, non-deleted products can be saved. */
async function savable(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const rows = await db
    .select({ id: products.id })
    .from(products)
    .where(and(inArray(products.id, ids), eq(products.status, "PUBLISHED"), isNull(products.deletedAt)));
  const found = new Set(rows.map((row) => row.id));
  return ids.filter((id) => found.has(id));
}

/** Saves or removes one product for the signed-in customer; returns the full list. */
export async function setWishlisted(input: { productId: string; saved: boolean }): Promise<Result<string[]>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  if (!productIdSchema.safeParse(input.productId).success) return fail("That piece isn’t available.");
  const userId = actor.user.id;

  if (input.saved) {
    const current = await getWishlistIds(userId);
    if (!current.includes(input.productId) && current.length >= MAX_WISHLIST) {
      return fail(`Your wishlist holds up to ${MAX_WISHLIST} pieces. Remove one to save another.`);
    }
    const [id] = await savable([input.productId]);
    if (!id) return fail("That piece isn’t available any more.");
    await db.insert(wishlistItems).values({ userId, productId: id }).onConflictDoNothing();
  } else {
    await db
      .delete(wishlistItems)
      .where(and(eq(wishlistItems.userId, userId), eq(wishlistItems.productId, input.productId)));
  }
  return ok(await getWishlistIds(userId));
}

/** Folds a guest's saved pieces into the account on sign-in; returns the merged list. */
export async function mergeGuestWishlist(ids: string[]): Promise<Result<string[]>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return fail("Your saved pieces couldn’t be read.");

  const current = await getWishlistIds(actor.user.id);
  const room = Math.max(0, MAX_WISHLIST - current.length);
  const incoming = (await savable(parsed.data.filter((id) => !current.includes(id)))).slice(0, room);
  if (incoming.length > 0) {
    await db
      .insert(wishlistItems)
      .values(incoming.map((productId) => ({ userId: actor.user.id, productId })))
      .onConflictDoNothing();
  }
  return ok(await getWishlistIds(actor.user.id));
}

/** Product cards for a guest's locally saved ids. Public catalog data only. */
export async function loadWishlistProducts(ids: string[]): Promise<Result<CatalogProduct[]>> {
  const limit = await rateLimit("search", clientIp(await headers()));
  if (!limit.success) return fail(retryMessage(limit.retryAfter));
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return ok([]);
  return ok(await wishlistProductsFor(parsed.data));
}
