import "server-only";

import { and, asc, count, desc, eq, inArray, isNull, or, type SQL } from "drizzle-orm";

import { db } from "@/db/client";
import {
  accounts,
  addresses,
  orderEvents,
  orderItems,
  orders,
  products,
  reviews,
  users,
  wishlistItems,
} from "@/db/schema";
import type { AddressSnapshot } from "@/db/schema/commerce";
import type { CurrentUser } from "@/lib/auth/session";

import type { OrderStatus } from "../orders/status";
import type { SavedAddress } from "./limits";
import type { OrderTimelineEvent } from "./timeline";

export type { SavedAddress } from "./limits";

/**
 * Reads for the customer account. Every query is scoped to the signed-in user
 * in SQL, never filtered afterwards, so another customer's order number or
 * address id simply finds nothing.
 */

/**
 * Orders that belong to this customer: placed while signed in, or placed as a
 * guest with the same email. Guest orders count only once the email is
 * verified, so registering with someone else's address doesn't reveal theirs.
 */
export async function ownedOrders(user: CurrentUser): Promise<SQL> {
  const [row] = await db
    .select({ verified: users.emailVerified })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  const mine = eq(orders.userId, user.id);
  if (!row?.verified) return mine;
  return or(mine, and(isNull(orders.userId), eq(orders.email, user.email.toLowerCase()))) ?? mine;
}

export interface OrderSummary {
  id: string;
  number: string;
  status: OrderStatus;
  createdAt: Date;
  totalCents: number;
  itemCount: number;
  thumbnails: { url: string; alt: string }[];
}

export const ORDERS_PAGE_SIZE = 10;

export async function getOrderSummaries(
  user: CurrentUser,
  page = 1,
): Promise<{ orders: OrderSummary[]; total: number }> {
  const where = await ownedOrders(user);
  const [rows, [totalRow]] = await Promise.all([
    db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        createdAt: orders.createdAt,
        totalCents: orders.totalCents,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt))
      .limit(ORDERS_PAGE_SIZE * page),
    db.select({ total: count() }).from(orders).where(where),
  ]);
  if (rows.length === 0) return { orders: [], total: totalRow?.total ?? 0 };

  const items = await db
    .select({
      orderId: orderItems.orderId,
      quantity: orderItems.quantity,
      imageUrl: orderItems.imageUrl,
      productName: orderItems.productName,
    })
    .from(orderItems)
    .where(
      inArray(
        orderItems.orderId,
        rows.map((row) => row.id),
      ),
    );

  return {
    total: totalRow?.total ?? 0,
    orders: rows.map((row) => {
      const own = items.filter((item) => item.orderId === row.id);
      return {
        ...row,
        itemCount: own.reduce((sum, item) => sum + item.quantity, 0),
        thumbnails: own.flatMap((item) =>
          item.imageUrl ? [{ url: item.imageUrl, alt: item.productName }] : [],
        ),
      };
    }),
  };
}

export interface OrderDetail {
  id: string;
  number: string;
  status: OrderStatus;
  email: string;
  createdAt: Date;
  paidAt: Date | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
  refundedAt: Date | null;
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shippingAddress: AddressSnapshot;
  carrier: string | null;
  trackingNumber: string | null;
  items: {
    id: string;
    productId: string | null;
    variantId: string | null;
    productSlug: string | null;
    productName: string;
    variantTitle: string;
    imageUrl: string | null;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }[];
  events: OrderTimelineEvent[];
}

/** One order by its number, or null when it doesn't exist or isn't this customer's. */
export async function getOrderDetail(user: CurrentUser, number: string): Promise<OrderDetail | null> {
  const where = await ownedOrders(user);
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.number, number), where))
    .limit(1);
  if (!order) return null;

  const [items, events] = await Promise.all([
    db
      .select({
        id: orderItems.id,
        productId: orderItems.productId,
        variantId: orderItems.variantId,
        productSlug: products.slug,
        productName: orderItems.productName,
        variantTitle: orderItems.variantTitle,
        imageUrl: orderItems.imageUrl,
        unitPriceCents: orderItems.unitPriceCents,
        quantity: orderItems.quantity,
        lineTotalCents: orderItems.lineTotalCents,
      })
      .from(orderItems)
      .leftJoin(products, eq(products.id, orderItems.productId))
      .where(eq(orderItems.orderId, order.id)),
    db
      .select({
        id: orderEvents.id,
        type: orderEvents.type,
        toStatus: orderEvents.toStatus,
        message: orderEvents.message,
        createdAt: orderEvents.createdAt,
      })
      .from(orderEvents)
      // Internal notes (oversold, discount overuse) stay staff-only.
      .where(and(eq(orderEvents.orderId, order.id), eq(orderEvents.customerVisible, true)))
      .orderBy(asc(orderEvents.createdAt)),
  ]);

  return {
    id: order.id,
    number: order.number,
    status: order.status,
    email: order.email,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    shippedAt: order.shippedAt,
    deliveredAt: order.deliveredAt,
    cancelledAt: order.cancelledAt,
    refundedAt: order.refundedAt,
    subtotalCents: order.subtotalCents,
    discountCents: order.discountCents,
    discountCode: order.discountCode,
    shippingCents: order.shippingCents,
    taxCents: order.taxCents,
    totalCents: order.totalCents,
    shippingAddress: order.shippingAddress,
    carrier: order.carrier,
    trackingNumber: order.trackingNumber,
    items,
    events,
  };
}

export async function getAddresses(user: CurrentUser): Promise<SavedAddress[]> {
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, user.id))
    .orderBy(desc(addresses.isDefault), asc(addresses.createdAt));
}

export async function getDefaultAddress(userId: string): Promise<SavedAddress | null> {
  const [row] = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), asc(addresses.createdAt))
    .limit(1);
  return row ?? null;
}

export interface OwnReview {
  id: string;
  productName: string;
  productSlug: string;
  rating: number;
  title: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: Date;
}

export async function getOwnReviews(user: CurrentUser): Promise<OwnReview[]> {
  return db
    .select({
      id: reviews.id,
      productName: products.name,
      productSlug: products.slug,
      rating: reviews.rating,
      title: reviews.title,
      status: reviews.status,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(products, eq(products.id, reviews.productId))
    .where(eq(reviews.userId, user.id))
    .orderBy(desc(reviews.createdAt));
}

export async function getWishlistCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, userId));
  return row?.total ?? 0;
}

/** True when the customer can sign in with a password (not Google only). */
export async function hasPassword(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, "credential")))
    .limit(1);
  return row !== undefined;
}
