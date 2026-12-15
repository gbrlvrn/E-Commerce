import { describe, expect, it } from "vitest";

import { discountFormSchema, type DiscountFormValues, toManilaInput } from "./discount";

const valid: DiscountFormValues = {
  code: " spring-15 ",
  description: "Spring sale",
  type: "PERCENTAGE",
  value: "15",
  scope: "ALL",
  collectionId: "",
  productId: "",
  minSubtotal: "",
  startsAt: "2026-03-01T00:00",
  endsAt: "2026-03-31T23:59",
  usageLimit: "",
  perCustomerLimit: "1",
  active: true,
};

const messages = (values: Partial<DiscountFormValues>) =>
  discountFormSchema.safeParse({ ...valid, ...values }).error?.issues.map((issue) => issue.message) ?? [];

describe("discountFormSchema", () => {
  it("normalizes the code, reads dates as Manila time and fills defaults", () => {
    const parsed = discountFormSchema.parse(valid);
    expect(parsed).toMatchObject({
      code: "SPRING-15",
      value: 15,
      minSubtotalCents: 0,
      usageLimit: null,
      perCustomerLimit: 1,
    });
    expect(parsed.startsAt?.toISOString()).toBe("2026-02-28T16:00:00.000Z");
  });

  it("stores fixed amounts in cents", () => {
    expect(discountFormSchema.parse({ ...valid, type: "FIXED", value: "1,250.50" }).value).toBe(125_050);
    expect(messages({ type: "FIXED", value: "0" })).toContain("Enter an amount over ₱0, like 500.");
  });

  it("keeps percentages whole and within 1 to 100", () => {
    expect(messages({ value: "0" })).toContain("Enter a whole percent from 1 to 100.");
    expect(messages({ value: "101" })).toContain("Enter a whole percent from 1 to 100.");
    expect(messages({ value: "12.5" })).toContain("Enter a whole percent from 1 to 100.");
  });

  it("requires the scoped collection or product", () => {
    expect(messages({ scope: "COLLECTION" })).toContain("Choose a collection.");
    expect(messages({ scope: "PRODUCT", productId: "nope" })).toContain("Choose a product.");
    const scoped = discountFormSchema.parse({
      ...valid,
      scope: "COLLECTION",
      collectionId: "6f1f7c1e-1b1a-4c55-9d1e-0c1f2a3b4c5d",
      productId: "6f1f7c1e-1b1a-4c55-9d1e-0c1f2a3b4c5e",
    });
    expect(scoped.productId).toBeNull();
  });

  it("checks dates, limits and the code format", () => {
    expect(messages({ endsAt: "2026-02-01T00:00" })).toContain("The end must be after the start.");
    expect(messages({ usageLimit: "1", perCustomerLimit: "2" })).toContain(
      "The per-customer limit can’t be more than the total limit.",
    );
    expect(messages({ usageLimit: "0" })).toContain("The total limit must be at least 1.");
    expect(messages({ code: "10% OFF" }).length).toBeGreaterThan(0);
  });

  it("round-trips dates through the form", () => {
    expect(toManilaInput(new Date("2026-02-28T16:00:00Z"))).toBe("2026-03-01T00:00");
    expect(toManilaInput(null)).toBe("");
  });
});

describe("discountFormSchema on a first submit", () => {
  it("reports cross-field errors together with field errors", () => {
    expect(messages({ description: "", value: "120", scope: "PRODUCT" })).toEqual(
      expect.arrayContaining([
        "Describe the discount in at least 3 characters.",
        "Enter a whole percent from 1 to 100.",
        "Choose a product.",
      ]),
    );
  });
});
