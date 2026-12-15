/**
 * Discount code rules. Pure, so every failure message is unit tested; the
 * database lookups happen in cart queries and the checkout action, which
 * pass the discount record and the customer's past uses in.
 */
import { z } from "zod";

import { formatMoney } from "@/lib/money";

import { type DiscountRule, eligibleSubtotal, type PricingLine, subtotal } from "./pricing";

export const discountCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, "Enter a discount code")
  .regex(/^[A-Z0-9-]{3,20}$/, "Discount codes are 3 to 20 letters, numbers or hyphens");

export interface DiscountRecord extends DiscountRule {
  id: string;
  code: string;
  description: string;
  active: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  usageCount: number;
  perCustomerLimit: number | null;
  /** "Linen" or "Everyday Mug", for scoped codes. Null for store-wide codes. */
  scopeName: string | null;
}

export type DiscountFailure =
  | "not-found"
  | "inactive"
  | "not-started"
  | "expired"
  | "used-up"
  | "already-used"
  | "below-minimum"
  | "nothing-eligible";

export type DiscountCheck = { ok: true } | { ok: false; reason: DiscountFailure; message: string };

const day = new Intl.DateTimeFormat("en-PH", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Manila",
});

function failure(reason: DiscountFailure, message: string): DiscountCheck {
  return { ok: false, reason, message };
}

/**
 * Checks a code against the cart. `customerUses` is how many paid orders this
 * customer already used it on, or null when the customer isn't known yet
 * (a guest before Stripe collects their email; the webhook checks again).
 */
export function checkDiscount(
  code: string,
  discount: DiscountRecord | null,
  context: { now: Date; lines: PricingLine[]; customerUses: number | null },
): DiscountCheck {
  if (!discount)
    return failure("not-found", `We don’t recognise “${code}”. Check the spelling and try again.`);
  const label = `“${discount.code}”`;
  if (!discount.active) return failure("inactive", `${label} is no longer active.`);
  if (discount.startsAt && context.now < discount.startsAt) {
    return failure("not-started", `${label} starts on ${day.format(discount.startsAt)}.`);
  }
  if (discount.endsAt && context.now > discount.endsAt) {
    return failure("expired", `${label} expired on ${day.format(discount.endsAt)}.`);
  }
  if (discount.usageLimit !== null && discount.usageCount >= discount.usageLimit) {
    return failure("used-up", `${label} has been fully redeemed.`);
  }
  if (
    discount.perCustomerLimit !== null &&
    context.customerUses !== null &&
    context.customerUses >= discount.perCustomerLimit
  ) {
    return failure(
      "already-used",
      discount.perCustomerLimit === 1
        ? `You’ve already used ${label}.`
        : `You’ve already used ${label} ${discount.perCustomerLimit} times, its limit.`,
    );
  }
  const cartSubtotal = subtotal(context.lines);
  if (cartSubtotal < discount.minSubtotalCents) {
    return failure(
      "below-minimum",
      `${label} needs a subtotal of ${formatMoney(discount.minSubtotalCents)}. Add ${formatMoney(
        discount.minSubtotalCents - cartSubtotal,
      )} more to use it.`,
    );
  }
  if (eligibleSubtotal(context.lines, discount) === 0) {
    return failure(
      "nothing-eligible",
      discount.scopeName
        ? `${label} only applies to ${discount.scopeName}. Add something from it to use the code.`
        : `${label} doesn’t apply to anything in your cart.`,
    );
  }
  return { ok: true };
}
