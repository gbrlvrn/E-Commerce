import { describe, expect, it } from "vitest";

import {
  type DiscountRule,
  discountAmount,
  priceCart,
  type PricingLine,
  shippingFor,
  vatIncluded,
} from "./pricing";

const shipping = { freeShippingThresholdCents: 350_000, flatShippingCents: 15_000 };
const mug: PricingLine = {
  productId: "mug",
  collectionIds: ["tableware"],
  unitPriceCents: 115_000,
  quantity: 2,
};
const napkins: PricingLine = {
  productId: "napkins",
  collectionIds: ["linen"],
  unitPriceCents: 89_000,
  quantity: 1,
};

const rule = (overrides: Partial<DiscountRule>): DiscountRule => ({
  type: "PERCENTAGE",
  value: 10,
  scope: "ALL",
  collectionId: null,
  productId: null,
  minSubtotalCents: 0,
  ...overrides,
});

describe("priceCart", () => {
  it("adds lines, charges flat shipping under the threshold and reports the VAT inside", () => {
    expect(priceCart([mug], null, shipping)).toEqual({
      itemCount: 2,
      subtotalCents: 230_000,
      discountCents: 0,
      shippingCents: 15_000,
      taxCents: 26_250,
      totalCents: 245_000,
      freeShippingRemainingCents: 120_000,
    });
  });

  it("ships free from the threshold, measured after the discount", () => {
    const lines = [mug, napkins]; // ₱3,190
    expect(priceCart([...lines, { ...napkins, productId: "x" }], null, shipping).shippingCents).toBe(0); // ₱4,080
    const discounted = priceCart([...lines, { ...napkins, productId: "x" }], rule({ value: 20 }), shipping);
    expect(discounted.discountCents).toBe(81_600);
    expect(discounted.shippingCents).toBe(15_000); // ₱3,264 after the discount
    expect(discounted.freeShippingRemainingCents).toBe(23_600);
  });

  it("is all zeros for an empty cart", () => {
    expect(priceCart([], null, shipping)).toMatchObject({ itemCount: 0, totalCents: 0, shippingCents: 0 });
  });
});

describe("discountAmount", () => {
  it("takes a rounded percentage of the eligible lines only", () => {
    expect(
      discountAmount([mug, napkins], rule({ value: 15, scope: "COLLECTION", collectionId: "linen" })),
    ).toBe(13_350);
    expect(discountAmount([mug, napkins], rule({ value: 15, scope: "PRODUCT", productId: "mug" }))).toBe(
      34_500,
    );
  });

  it("caps a fixed amount at what it applies to", () => {
    expect(discountAmount([napkins], rule({ type: "FIXED", value: 100_000 }))).toBe(89_000);
    expect(discountAmount([mug], rule({ type: "FIXED", value: 50_000 }))).toBe(50_000);
  });

  it("is zero below the minimum spend or with nothing eligible", () => {
    expect(discountAmount([napkins], rule({ minSubtotalCents: 400_000 }))).toBe(0);
    expect(discountAmount([mug], rule({ scope: "COLLECTION", collectionId: "linen" }))).toBe(0);
  });
});

describe("helpers", () => {
  it("never charges shipping on an empty cart", () => {
    expect(shippingFor(0, 0, shipping)).toBe(0);
  });

  it("extracts 12% VAT from an inclusive price", () => {
    expect(vatIncluded(112_000)).toBe(12_000);
  });
});
