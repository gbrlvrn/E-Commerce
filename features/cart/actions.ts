"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";

import { trackCurrentVisitor } from "@/features/analytics/track";
import { clientIp, rateLimit, retryMessage } from "@/lib/rate-limit";
import { fail, ok, type Result } from "@/lib/result";

import { checkDiscount, discountCodeSchema } from "./discounts";
import { addLine, MAX_QUANTITY, setLineQuantity } from "./lines";
import {
  currentLines,
  customerDiscountUses,
  findDiscount,
  loadPurchasable,
  priceStoredCart,
  readCart,
  saveCart,
} from "./server";
import type { CartView } from "./types";

/**
 * Cart mutations. Each takes ids and quantities only, re-reads prices and
 * stock from the database, saves, and returns the freshly priced cart for the
 * drawer to show. A signed-in customer's leftover guest cart is folded in on
 * the first write after sign-in.
 */

const variantIdSchema = z.uuid("That product variant doesn’t exist.");
const addSchema = z.object({
  variantId: variantIdSchema,
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
});
const updateSchema = z.object({
  variantId: variantIdSchema,
  quantity: z.number().int().min(0).max(MAX_QUANTITY),
});

const UNAVAILABLE = "That piece isn’t available any more.";

export async function getCart(): Promise<Result<CartView>> {
  return ok((await priceStoredCart(await readCart())).view);
}

export async function addToCart(input: { variantId: string; quantity: number }): Promise<Result<CartView>> {
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return fail(UNAVAILABLE);
  const { variantId, quantity } = parsed.data;

  const stored = await readCart();
  const lines = currentLines(stored);
  const variant = (await loadPurchasable([variantId])).get(variantId);
  if (!variant) return fail(UNAVAILABLE);

  const inCart = lines.find((line) => line.variantId === variantId)?.quantity ?? 0;
  if (variant.stock === 0) return fail(`${variant.productName} in ${variant.variantTitle} just sold out.`);
  if (inCart + quantity > variant.stock) {
    return fail(
      inCart > 0
        ? `Only ${variant.stock} left, and ${inCart} ${inCart === 1 ? "is" : "are"} already in your cart.`
        : `Only ${variant.stock} left.`,
    );
  }
  const view = await saveCart(stored, addLine(lines, variantId, quantity), stored.discountCode);
  after(() => trackCurrentVisitor("ADD_TO_CART", variant.productId));
  return ok(view);
}

export async function updateCartLine(input: {
  variantId: string;
  quantity: number;
}): Promise<Result<CartView>> {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return fail("Choose a quantity between 0 and 99.");
  const stored = await readCart();
  return ok(
    await saveCart(
      stored,
      setLineQuantity(currentLines(stored), parsed.data.variantId, parsed.data.quantity),
      stored.discountCode,
    ),
  );
}

export async function removeCartLine(variantId: string): Promise<Result<CartView>> {
  return updateCartLine({ variantId, quantity: 0 });
}

/** Called once by the client after sign-in when the server reports a pending guest cart. */
export async function mergeGuestCart(): Promise<Result<CartView>> {
  const stored = await readCart();
  return ok(await saveCart(stored, currentLines(stored), stored.discountCode));
}

export async function applyDiscount(input: { code: string }): Promise<Result<CartView, "code">> {
  const limit = await rateLimit("discount", clientIp(await headers()));
  if (!limit.success) return fail(retryMessage(limit.retryAfter));

  const parsed = discountCodeSchema.safeParse(input.code);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the code and try again.";
    return fail(message, { code: [message] });
  }
  const code = parsed.data;

  const stored = await readCart();
  const lines = currentLines(stored);
  const priced = await priceStoredCart({ ...stored, lines, discountCode: null, pendingGuestLines: [] });
  if (priced.pricingLines.length === 0) {
    return fail("Add something to your cart first.", { code: ["Add something to your cart first."] });
  }
  const record = await findDiscount(code);
  const uses =
    record && record.perCustomerLimit !== null && stored.user
      ? await customerDiscountUses(record.id, { userId: stored.user.id, email: stored.user.email })
      : null;
  const check = checkDiscount(code, record, {
    now: new Date(),
    lines: priced.pricingLines,
    customerUses: uses,
  });
  if (!check.ok) return fail(check.message, { code: [check.message] });

  return ok(await saveCart(stored, lines, code));
}

export async function removeDiscount(): Promise<Result<CartView>> {
  const stored = await readCart();
  return ok(await saveCart(stored, currentLines(stored), null));
}
