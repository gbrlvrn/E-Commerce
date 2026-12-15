import "server-only";

import { and, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db/client";
import { orderItems, orders, reviews } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth/session";

import { ownedOrders } from "../account/queries";
import { type ExistingReview, reviewEligibility, type ReviewEligibility } from "./eligibility";

const reviewColumns = {
  id: reviews.id,
  rating: reviews.rating,
  title: reviews.title,
  body: reviews.body,
  status: reviews.status,
};

/** The latest of this customer's orders containing the product, by status group. */
async function purchases(user: CurrentUser, productId: string) {
  const owned = await ownedOrders(user);
  const rows = await db
    .select({ id: orders.id, status: orders.status })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(
      and(
        owned,
        eq(orderItems.productId, productId),
        inArray(orders.status, ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"]),
      ),
    )
    .orderBy(desc(orders.createdAt));
  return {
    deliveredOrderId: rows.find((row) => row.status === "DELIVERED")?.id ?? null,
    hasUndeliveredOrder: rows.some((row) => row.status !== "DELIVERED"),
  };
}

export async function getReviewEligibility(
  user: CurrentUser | null,
  productId: string,
): Promise<ReviewEligibility> {
  if (!user)
    return reviewEligibility({
      signedIn: false,
      deliveredOrderId: null,
      hasUndeliveredOrder: false,
      existing: null,
    });
  const [bought, [existing]] = await Promise.all([
    purchases(user, productId),
    db
      .select(reviewColumns)
      .from(reviews)
      .where(and(eq(reviews.userId, user.id), eq(reviews.productId, productId)))
      .limit(1),
  ]);
  return reviewEligibility({ signedIn: true, ...bought, existing: existing ?? null });
}

/**
 * For a delivered order's items: the customer's existing review of each
 * product, or null where they haven't written one yet.
 */
export async function getReviewableProducts(
  userId: string,
  items: { productId: string | null }[],
): Promise<Map<string, ExistingReview | null>> {
  const productIds = [...new Set(items.flatMap((item) => (item.productId ? [item.productId] : [])))];
  const result = new Map<string, ExistingReview | null>(productIds.map((id) => [id, null]));
  if (productIds.length === 0) return result;
  const rows = await db
    .select({ ...reviewColumns, productId: reviews.productId })
    .from(reviews)
    .where(and(eq(reviews.userId, userId), inArray(reviews.productId, productIds)));
  for (const { productId, ...review } of rows) result.set(productId, review);
  return result;
}
