import { describe, expect, it } from "vitest";

import { planReorder, type ReorderItem } from "./reorder";

const item = (variantId: string | null, quantity: number, unitPriceCents = 115_000): ReorderItem => ({
  variantId,
  productName: "Everyday Mug",
  variantTitle: "Ash",
  unitPriceCents,
  quantity,
});

describe("planReorder", () => {
  it("adds every available item at its ordered quantity", () => {
    const plan = planReorder([item("a", 2)], new Map([["a", { stock: 10, unitPriceCents: 115_000 }]]), []);
    expect(plan).toEqual({ lines: [{ variantId: "a", quantity: 2 }], added: 2, notes: [] });
  });

  it("caps at the stock left after what's already in the cart", () => {
    const plan = planReorder([item("a", 3)], new Map([["a", { stock: 4, unitPriceCents: 115_000 }]]), [
      { variantId: "a", quantity: 2 },
    ]);
    expect(plan.lines).toEqual([{ variantId: "a", quantity: 4 }]);
    expect(plan.added).toBe(2);
    expect(plan.notes).toEqual(["Only 2 Everyday Mug (Ash) left, so we added 2."]);
  });

  it("explains removed, sold-out and repriced items", () => {
    const plan = planReorder(
      [item(null, 1), item("gone", 1), item("out", 1), item("dearer", 1, 100_000)],
      new Map([
        ["out", { stock: 0, unitPriceCents: 115_000 }],
        ["dearer", { stock: 5, unitPriceCents: 115_000 }],
      ]),
      [],
    );
    expect(plan.added).toBe(1);
    expect(plan.notes).toEqual([
      "Everyday Mug (Ash) isn’t sold any more.",
      "Everyday Mug (Ash) isn’t sold any more.",
      "Everyday Mug (Ash) is sold out.",
      "Everyday Mug (Ash) is now ₱1,150.00 (you paid ₱1,000.00).",
    ]);
  });

  it("says so when the cart already holds all the stock", () => {
    const plan = planReorder([item("a", 1)], new Map([["a", { stock: 2, unitPriceCents: 115_000 }]]), [
      { variantId: "a", quantity: 2 },
    ]);
    expect(plan.added).toBe(0);
    expect(plan.notes[0]).toBe("Your cart already has all 2 Everyday Mug (Ash) we have.");
  });
});
