import { describe, expect, it } from "vitest";

import {
  buildOrderDraft,
  OrderDraftError,
  type SessionLine,
  type SessionSnapshot,
  type VariantSnapshot,
} from "./order-from-session";

const mug = "00000000-0000-4000-8000-00000000000a";
const vase = "00000000-0000-4000-8000-00000000000b";
const paidAt = new Date("2026-12-12T06:00:00Z");

const session = (overrides: Partial<SessionSnapshot> = {}): SessionSnapshot => ({
  id: "cs_test_1",
  paymentIntentId: "pi_1",
  paymentStatus: "paid",
  currency: "php",
  email: "Ana@Example.com",
  phone: "+639171234567",
  shipping: {
    name: "Ana Reyes",
    address: {
      line1: "12 Mabini St",
      line2: null,
      city: "Quezon City",
      state: "Metro Manila",
      postalCode: "1100",
      country: "PH",
    },
  },
  amountSubtotal: 345_000,
  amountDiscount: 34_500,
  amountShipping: 15_000,
  amountTotal: 325_500,
  metadata: { userId: "user_1", discountId: "d1", discountCode: "WELCOME10" },
  ...overrides,
});

const lines: SessionLine[] = [
  { variantId: mug, quantity: 2, unitAmount: 115_000 },
  { variantId: vase, quantity: 1, unitAmount: 115_000 },
];

const variants = new Map<string, VariantSnapshot>([
  [
    mug,
    { productId: "p1", productName: "Everyday Mug", variantTitle: "Ash", sku: "MUG-ASH", imageUrl: null },
  ],
  [
    vase,
    {
      productId: "p2",
      productName: "Ribbed Vase",
      variantTitle: "Iron",
      sku: "VASE-IRON",
      imageUrl: "x.jpg",
    },
  ],
]);

describe("buildOrderDraft", () => {
  it("records what Stripe charged, with item snapshots and VAT included", () => {
    const draft = buildOrderDraft(session(), lines, variants, paidAt);
    expect(draft.order).toMatchObject({
      userId: "user_1",
      email: "ana@example.com",
      status: "PAID",
      currency: "PHP",
      subtotalCents: 345_000,
      discountCents: 34_500,
      shippingCents: 15_000,
      totalCents: 325_500,
      taxCents: 34_875,
      discountId: "d1",
      discountCode: "WELCOME10",
      paidAt,
    });
    expect(draft.order.shippingAddress).toEqual({
      fullName: "Ana Reyes",
      phone: "+639171234567",
      line1: "12 Mabini St",
      city: "Quezon City",
      province: "Metro Manila",
      postalCode: "1100",
      country: "PH",
    });
    expect(draft.items[0]).toMatchObject({
      productName: "Everyday Mug",
      sku: "MUG-ASH",
      lineTotalCents: 230_000,
    });
    expect(draft.stock).toEqual([
      { variantId: mug, quantity: 2 },
      { variantId: vase, quantity: 1 },
    ]);
    expect(draft.warnings).toEqual([]);
  });

  it("leaves an unpaid session pending, for delayed payment methods", () => {
    const draft = buildOrderDraft(session({ paymentStatus: "unpaid" }), lines, variants, paidAt);
    expect(draft.order.status).toBe("PENDING");
    expect(draft.order.paidAt).toBeNull();
  });

  it("treats empty metadata as a guest order without a discount", () => {
    const draft = buildOrderDraft(session({ metadata: {} }), lines, variants, paidAt);
    expect(draft.order).toMatchObject({ userId: null, discountId: null, discountCode: null });
  });

  it("flags line items that don't add up to Stripe's subtotal", () => {
    const draft = buildOrderDraft(session({ amountSubtotal: 300_000 }), lines, variants, paidAt);
    expect(draft.warnings).toHaveLength(1);
  });

  it("refuses sessions it can't turn into an order", () => {
    expect(() => buildOrderDraft(session({ email: null }), lines, variants, paidAt)).toThrow(OrderDraftError);
    expect(() => buildOrderDraft(session({ shipping: null }), lines, variants, paidAt)).toThrow(
      OrderDraftError,
    );
    expect(() =>
      buildOrderDraft(session(), [{ variantId: null, quantity: 1, unitAmount: 1 }], variants, paidAt),
    ).toThrow(OrderDraftError);
  });
});
