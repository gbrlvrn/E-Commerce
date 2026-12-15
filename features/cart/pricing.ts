/**
 * Cart math, shared by the cart drawer, the checkout Server Action and the
 * Stripe webhook so the customer, Stripe and the order record always agree.
 * Pure functions over integer cents: no database, no floats in the result.
 *
 * Prices in the Philippines include 12% VAT, so tax is reported as the VAT
 * contained in the total, never added on top.
 */

export const VAT_RATE = 0.12;

export interface ShippingRules {
  freeShippingThresholdCents: number;
  flatShippingCents: number;
}

export interface PricingLine {
  productId: string;
  collectionIds: string[];
  unitPriceCents: number;
  quantity: number;
}

/** The parts of a discount that affect the amount. Validity (dates, limits) is checked in discounts.ts. */
export interface DiscountRule {
  type: "PERCENTAGE" | "FIXED";
  /** PERCENTAGE: whole percent. FIXED: cents. */
  value: number;
  scope: "ALL" | "COLLECTION" | "PRODUCT";
  collectionId: string | null;
  productId: string | null;
  minSubtotalCents: number;
}

export interface CartTotals {
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  /** VAT included in totalCents. */
  taxCents: number;
  totalCents: number;
  /** How much more to spend (after the discount) for free shipping. 0 when it already applies. */
  freeShippingRemainingCents: number;
}

export function lineTotal(line: Pick<PricingLine, "unitPriceCents" | "quantity">): number {
  return line.unitPriceCents * line.quantity;
}

export function subtotal(lines: PricingLine[]): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function appliesToLine(rule: DiscountRule, line: PricingLine): boolean {
  switch (rule.scope) {
    case "ALL":
      return true;
    case "COLLECTION":
      return rule.collectionId !== null && line.collectionIds.includes(rule.collectionId);
    case "PRODUCT":
      return rule.productId !== null && line.productId === rule.productId;
  }
}

/** Subtotal of the lines the discount covers. */
export function eligibleSubtotal(lines: PricingLine[], rule: DiscountRule): number {
  return subtotal(lines.filter((line) => appliesToLine(rule, line)));
}

/**
 * The discount in cents: a percentage of the eligible lines (rounded to the
 * nearest centavo), or a fixed amount capped at the eligible subtotal. The
 * minimum spend is measured on the whole cart. Returns 0 when it doesn't apply.
 */
export function discountAmount(lines: PricingLine[], rule: DiscountRule): number {
  if (subtotal(lines) < rule.minSubtotalCents) return 0;
  const eligible = eligibleSubtotal(lines, rule);
  if (eligible === 0) return 0;
  return rule.type === "PERCENTAGE"
    ? Math.round((eligible * rule.value) / 100)
    : Math.min(rule.value, eligible);
}

/** Free from the threshold (measured after the discount), flat otherwise. An empty cart ships nothing. */
export function shippingFor(afterDiscountCents: number, itemCount: number, rules: ShippingRules): number {
  if (itemCount === 0) return 0;
  return afterDiscountCents >= rules.freeShippingThresholdCents ? 0 : rules.flatShippingCents;
}

export function vatIncluded(totalCents: number): number {
  return Math.round((totalCents * VAT_RATE) / (1 + VAT_RATE));
}

export function priceCart(
  lines: PricingLine[],
  rule: DiscountRule | null,
  shipping: ShippingRules,
): CartTotals {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotalCents = subtotal(lines);
  const discountCents = rule ? discountAmount(lines, rule) : 0;
  const afterDiscount = subtotalCents - discountCents;
  const shippingCents = shippingFor(afterDiscount, itemCount, shipping);
  const totalCents = afterDiscount + shippingCents;
  return {
    itemCount,
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents: vatIncluded(totalCents),
    totalCents,
    freeShippingRemainingCents:
      itemCount === 0
        ? shipping.freeShippingThresholdCents
        : Math.max(0, shipping.freeShippingThresholdCents - afterDiscount),
  };
}
