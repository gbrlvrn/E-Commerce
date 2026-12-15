import "server-only";

import { and, asc, count, eq, inArray, isNull, or } from "drizzle-orm";
import { cacheLife, cacheTag, io } from "next/cache";
import { cookies } from "next/headers";

import { db } from "@/db/client";
import {
  cartItems,
  carts,
  collections,
  discountRedemptions,
  discounts,
  productCollections,
  productImages,
  products,
  storeSettings,
  variants,
} from "@/db/schema";
import { type CurrentUser, getCurrentUser } from "@/lib/auth/session";
import { env, serviceEnv } from "@/lib/env";
import { site } from "@/lib/site";

import { checkDiscount, type DiscountRecord } from "./discounts";
import { decodeGuestCart, encodeGuestCart, GUEST_CART_COOKIE, GUEST_CART_MAX_AGE } from "./guest-cookie";
import { type CartLineInput, clampToStock, mergeLines } from "./lines";
import { priceCart, type PricingLine, type ShippingRules } from "./pricing";
import type { CartLine, CartNotice, CartView } from "./types";

/**
 * Where a cart lives: the `carts` table for signed-in customers, a signed
 * cookie for guests. Everything else in the cart feature goes through
 * readCart/writeCart and never cares which.
 */

export const DISCOUNT_COOKIE = "nc_discount";

export const storeTags = { settings: "store-settings" } as const;

/** Shipping rules from store settings (editable in admin later), with the site defaults as a fallback. */
export async function getShippingRules(): Promise<ShippingRules> {
  "use cache";
  cacheTag(storeTags.settings);
  cacheLife("hours");
  const [row] = await db
    .select({
      freeShippingThresholdCents: storeSettings.freeShippingThresholdCents,
      flatShippingCents: storeSettings.flatShippingCents,
    })
    .from(storeSettings)
    .limit(1);
  return (
    row ?? {
      freeShippingThresholdCents: site.freeShippingThresholdCents,
      flatShippingCents: site.flatShippingCents,
    }
  );
}

function cookieSecret(): string {
  return serviceEnv("auth").BETTER_AUTH_SECRET;
}

export interface StoredCart {
  user: CurrentUser | null;
  lines: CartLineInput[];
  discountCode: string | null;
  /** Guest lines still in the cookie for a signed-in customer, waiting to be merged. */
  pendingGuestLines: CartLineInput[];
}

export async function readCart(): Promise<StoredCart> {
  const [user, jar] = await Promise.all([getCurrentUser(), cookies()]);
  const guestLines = decodeGuestCart(jar.get(GUEST_CART_COOKIE)?.value, cookieSecret());
  if (!user) {
    return {
      user: null,
      lines: guestLines,
      discountCode: jar.get(DISCOUNT_COOKIE)?.value ?? null,
      pendingGuestLines: [],
    };
  }
  const [cart] = await db.select().from(carts).where(eq(carts.userId, user.id)).limit(1);
  const lines = cart
    ? await db
        .select({ variantId: cartItems.variantId, quantity: cartItems.quantity })
        .from(cartItems)
        .where(eq(cartItems.cartId, cart.id))
        .orderBy(asc(cartItems.createdAt))
    : [];
  return { user, lines, discountCode: cart?.discountCode ?? null, pendingGuestLines: guestLines };
}

/** Saves the cart where it belongs. Only callable from Server Actions and Route Handlers (it sets cookies). */
export async function writeCart(
  user: CurrentUser | null,
  lines: CartLineInput[],
  discountCode: string | null,
) {
  const jar = await cookies();
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_CART_MAX_AGE,
  };

  if (!user) {
    if (lines.length > 0) jar.set(GUEST_CART_COOKIE, encodeGuestCart(lines, cookieSecret()), cookieOptions);
    else jar.delete(GUEST_CART_COOKIE);
    if (discountCode) jar.set(DISCOUNT_COOKIE, discountCode, cookieOptions);
    else jar.delete(DISCOUNT_COOKIE);
    return;
  }

  await db.transaction(async (tx) => {
    const [cart] = await tx
      .insert(carts)
      .values({ userId: user.id, discountCode })
      .onConflictDoUpdate({ target: carts.userId, set: { discountCode, updatedAt: new Date() } })
      .returning({ id: carts.id });
    if (!cart) throw new Error("Could not save the cart.");
    await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    if (lines.length > 0) {
      // Spread createdAt by a millisecond per line so the stored order is the order they were added.
      const base = Date.now();
      await tx.insert(cartItems).values(
        lines.map((line, index) => ({
          cartId: cart.id,
          variantId: line.variantId,
          quantity: line.quantity,
          createdAt: new Date(base + index),
        })),
      );
    }
  });
}

/** Forgets the guest cookie once its lines are in the customer's cart. */
export async function clearGuestCookies() {
  const jar = await cookies();
  jar.delete(GUEST_CART_COOKIE);
  jar.delete(DISCOUNT_COOKIE);
}

export interface PurchasableVariant {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  variantTitle: string;
  options: CartLine["options"];
  unitPriceCents: number;
  compareAtCents: number | null;
  stock: number;
  collectionIds: string[];
  image: CartLine["image"];
}

/** Variants that can be bought right now: published product, neither deleted. */
export async function loadPurchasable(variantIds: string[]): Promise<Map<string, PurchasableVariant>> {
  const result = new Map<string, PurchasableVariant>();
  if (variantIds.length === 0) return result;

  const rows = await db
    .select({
      variantId: variants.id,
      productId: products.id,
      slug: products.slug,
      productName: products.name,
      variantTitle: variants.title,
      options: variants.options,
      unitPriceCents: variants.priceCents,
      compareAtCents: variants.compareAtCents,
      stock: variants.stock,
    })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(
      and(
        inArray(variants.id, variantIds),
        isNull(variants.deletedAt),
        isNull(products.deletedAt),
        eq(products.status, "PUBLISHED"),
      ),
    );
  if (rows.length === 0) return result;

  const productIds = [...new Set(rows.map((row) => row.productId))];
  const [images, links] = await Promise.all([
    db
      .select({
        productId: productImages.productId,
        variantId: productImages.variantId,
        url: productImages.url,
        alt: productImages.alt,
        blurDataUrl: productImages.blurDataUrl,
      })
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.position)),
    db
      .select({ productId: productCollections.productId, collectionId: productCollections.collectionId })
      .from(productCollections)
      .where(inArray(productCollections.productId, productIds)),
  ]);

  for (const row of rows) {
    const own = images.filter((image) => image.productId === row.productId);
    const image = own.find((candidate) => candidate.variantId === row.variantId) ?? own[0];
    result.set(row.variantId, {
      ...row,
      collectionIds: links
        .filter((link) => link.productId === row.productId)
        .map((link) => link.collectionId),
      image: image ? { url: image.url, alt: image.alt, blurDataUrl: image.blurDataUrl } : null,
    });
  }
  return result;
}

/** A discount and the name of what it's scoped to, by code. */
export async function findDiscount(code: string): Promise<DiscountRecord | null> {
  const [row] = await db
    .select({
      discount: discounts,
      collectionName: collections.name,
      productName: products.name,
    })
    .from(discounts)
    .leftJoin(collections, eq(collections.id, discounts.collectionId))
    .leftJoin(products, eq(products.id, discounts.productId))
    .where(eq(discounts.code, code))
    .limit(1);
  if (!row) return null;
  const { discount } = row;
  return {
    id: discount.id,
    code: discount.code,
    description: discount.description,
    type: discount.type,
    value: discount.value,
    scope: discount.scope,
    collectionId: discount.collectionId,
    productId: discount.productId,
    minSubtotalCents: discount.minSubtotalCents,
    active: discount.active,
    startsAt: discount.startsAt,
    endsAt: discount.endsAt,
    usageLimit: discount.usageLimit,
    usageCount: discount.usageCount,
    perCustomerLimit: discount.perCustomerLimit,
    scopeName:
      discount.scope === "COLLECTION"
        ? row.collectionName
        : discount.scope === "PRODUCT"
          ? row.productName
          : null,
  };
}

/** How many orders this customer already used a discount on, by account or email. */
export async function customerDiscountUses(
  discountId: string,
  customer: { userId: string | null; email: string },
) {
  const [row] = await db
    .select({ uses: count() })
    .from(discountRedemptions)
    .where(
      and(
        eq(discountRedemptions.discountId, discountId),
        customer.userId
          ? or(eq(discountRedemptions.userId, customer.userId), eq(discountRedemptions.email, customer.email))
          : eq(discountRedemptions.email, customer.email),
      ),
    );
  return row?.uses ?? 0;
}

export interface PricedCart {
  view: CartView;
  /** Lines after clamping to stock: what checkout charges for. */
  lines: CartLineInput[];
  pricingLines: (PricingLine & { variantId: string })[];
  discount: DiscountRecord | null;
  purchasable: Map<string, PurchasableVariant>;
}

const describeChange = (name: string, to: number) =>
  to === 0
    ? `${name} sold out, so we took it out of your cart.`
    : `Only ${to} ${name} left, so we lowered the quantity to ${to}.`;

/**
 * Prices stored lines against the database: drops what can't be bought,
 * caps quantities at stock and checks the saved discount code.
 */
export async function priceStoredCart(stored: StoredCart, at?: Date): Promise<PricedCart> {
  // Discount dates are checked against the request time, never a prerendered one.
  await io();
  const now = at ?? new Date();
  const lines =
    stored.pendingGuestLines.length > 0 ? mergeLines(stored.lines, stored.pendingGuestLines) : stored.lines;
  const [purchasable, shipping] = await Promise.all([
    loadPurchasable(lines.map((line) => line.variantId)),
    getShippingRules(),
  ]);

  const available = new Map([...purchasable].map(([id, variant]) => [id, variant.stock]));
  const clamped = clampToStock(lines, available);
  const notices: CartNotice[] = clamped.changes.map((change) => {
    const variant = purchasable.get(change.variantId);
    const name = variant ? `${variant.productName} (${variant.variantTitle})` : "An item";
    return {
      variantId: change.variantId,
      message: variant
        ? describeChange(name, change.to)
        : "An item is no longer available, so we took it out of your cart.",
    };
  });

  const cartLines: CartLine[] = [];
  const pricingLines: PricedCart["pricingLines"] = [];
  for (const line of clamped.lines) {
    const variant = purchasable.get(line.variantId);
    if (!variant) continue;
    const { collectionIds, ...shown } = variant;
    cartLines.push({
      ...shown,
      quantity: line.quantity,
      lineTotalCents: variant.unitPriceCents * line.quantity,
    });
    pricingLines.push({
      variantId: line.variantId,
      productId: variant.productId,
      collectionIds,
      unitPriceCents: variant.unitPriceCents,
      quantity: line.quantity,
    });
  }

  let discount: DiscountRecord | null = null;
  let discountError: string | null = null;
  if (stored.discountCode && pricingLines.length > 0) {
    const record = await findDiscount(stored.discountCode);
    const uses =
      record && record.perCustomerLimit !== null && stored.user
        ? await customerDiscountUses(record.id, { userId: stored.user.id, email: stored.user.email })
        : null;
    const check = checkDiscount(stored.discountCode, record, {
      now,
      lines: pricingLines,
      customerUses: uses,
    });
    if (check.ok && record) discount = record;
    else if (!check.ok) discountError = check.message;
  }

  const totals = priceCart(pricingLines, discount, shipping);
  return {
    view: {
      lines: cartLines,
      totals,
      discount: discount
        ? { code: discount.code, description: discount.description, amountCents: totals.discountCents }
        : null,
      discountError,
      notices,
      shipping,
      guestCartPending: stored.pendingGuestLines.length > 0,
    },
    lines: clamped.lines,
    pricingLines,
    discount,
    purchasable,
  };
}

/** For Server Components: the current visitor's cart, priced. Reads only. */
/** Lines to build on: the customer's cart with any leftover guest cart merged in. */
export function currentLines(stored: StoredCart): CartLineInput[] {
  return stored.pendingGuestLines.length > 0
    ? mergeLines(stored.lines, stored.pendingGuestLines)
    : stored.lines;
}

/**
 * Re-prices and saves new cart lines, returning the cart to show. Stock-clamped
 * lines are what gets persisted, so a saved cart never asks for more than exists.
 */
export async function saveCart(
  stored: StoredCart,
  lines: CartLineInput[],
  discountCode: string | null,
): Promise<CartView> {
  const priced = await priceStoredCart({ ...stored, lines, discountCode, pendingGuestLines: [] });
  await writeCart(stored.user, priced.lines, discountCode);
  if (stored.user && stored.pendingGuestLines.length > 0) await clearGuestCookies();
  return priced.view;
}

export async function getCartView(): Promise<CartView> {
  return (await priceStoredCart(await readCart())).view;
}
