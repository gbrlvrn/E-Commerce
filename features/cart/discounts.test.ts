import { describe, expect, it } from "vitest";

import { checkDiscount, discountCodeSchema, type DiscountRecord } from "./discounts";
import type { PricingLine } from "./pricing";

const now = new Date("2026-12-12T04:00:00Z");
const lines: PricingLine[] = [
  { productId: "mug", collectionIds: ["tableware"], unitPriceCents: 115_000, quantity: 2 },
];

const discount = (overrides: Partial<DiscountRecord> = {}): DiscountRecord => ({
  id: "d1",
  code: "STUDIO500",
  description: "₱500 off orders of ₱4,000 or more.",
  type: "FIXED",
  value: 50_000,
  scope: "ALL",
  collectionId: null,
  productId: null,
  minSubtotalCents: 0,
  active: true,
  startsAt: null,
  endsAt: null,
  usageLimit: null,
  usageCount: 0,
  perCustomerLimit: null,
  scopeName: null,
  ...overrides,
});

const check = (record: DiscountRecord | null, customerUses: number | null = null) =>
  checkDiscount("STUDIO500", record, { now, lines, customerUses });

describe("discountCodeSchema", () => {
  it("trims and uppercases", () => {
    expect(discountCodeSchema.parse("  welcome10 ")).toBe("WELCOME10");
  });

  it("rejects codes with other characters or the wrong length", () => {
    expect(discountCodeSchema.safeParse("10% OFF").success).toBe(false);
    expect(discountCodeSchema.safeParse("AB").success).toBe(false);
  });
});

describe("checkDiscount", () => {
  it("accepts a valid code", () => {
    expect(check(discount())).toEqual({ ok: true });
  });

  it.each([
    ["not-found", null, "We don’t recognise “STUDIO500”. Check the spelling and try again."],
    ["inactive", discount({ active: false }), "“STUDIO500” is no longer active."],
    [
      "not-started",
      discount({ startsAt: new Date("2027-01-05T00:00:00Z") }),
      "“STUDIO500” starts on January 5, 2027.",
    ],
    [
      "expired",
      discount({ endsAt: new Date("2026-01-03T15:59:00Z") }),
      "“STUDIO500” expired on January 3, 2026.",
    ],
    ["used-up", discount({ usageLimit: 200, usageCount: 200 }), "“STUDIO500” has been fully redeemed."],
    [
      "below-minimum",
      discount({ minSubtotalCents: 400_000 }),
      "“STUDIO500” needs a subtotal of ₱4,000.00. Add ₱1,700.00 more to use it.",
    ],
    [
      "nothing-eligible",
      discount({ scope: "COLLECTION", collectionId: "linen", scopeName: "Linen" }),
      "“STUDIO500” only applies to Linen. Add something from it to use the code.",
    ],
  ] as const)("explains %s", (reason, record, message) => {
    expect(check(record)).toEqual({ ok: false, reason, message });
  });

  it("checks per-customer limits only once the customer is known", () => {
    expect(check(discount({ perCustomerLimit: 1 }), null)).toEqual({ ok: true });
    expect(check(discount({ perCustomerLimit: 1 }), 1)).toEqual({
      ok: false,
      reason: "already-used",
      message: "You’ve already used “STUDIO500”.",
    });
  });
});
