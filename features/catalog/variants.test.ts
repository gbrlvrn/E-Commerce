import { describe, expect, it } from "vitest";

import { product, variant } from "./test-fixtures";
import {
  findVariant,
  initialSelection,
  optionValues,
  selectValue,
  stockLabel,
  stockLevel,
  valueState,
} from "./variants";

const variants = [
  variant({ options: { Glaze: "Ash", Size: "Small" }, stock: 0 }),
  variant({ options: { Glaze: "Ash", Size: "Large" }, stock: 6 }),
  variant({ options: { Glaze: "Moss", Size: "Large" }, stock: 2 }),
];

describe("optionValues", () => {
  it("lists values in variant order without duplicates", () => {
    expect(optionValues(variants, "Glaze")).toEqual(["Ash", "Moss"]);
    expect(optionValues(variants, "Size")).toEqual(["Small", "Large"]);
  });
});

describe("findVariant", () => {
  it("needs every option to match", () => {
    expect(findVariant(variants, { Glaze: "Moss", Size: "Large" })).toBe(variants[2]);
    expect(findVariant(variants, { Glaze: "Moss" })).toBeUndefined();
    expect(findVariant(variants, { Glaze: "Moss", Size: "Small" })).toBeUndefined();
  });
});

describe("initialSelection", () => {
  it("opens on the first variant in stock", () => {
    expect(initialSelection(variants)).toEqual({ Glaze: "Ash", Size: "Large" });
  });

  it("falls back to the first variant when everything is sold out", () => {
    const soldOut = product({ slug: "x", variants: [variant({ options: { Glaze: "Iron" }, stock: 0 })] });
    expect(initialSelection(soldOut.variants)).toEqual({ Glaze: "Iron" });
  });
});

describe("valueState", () => {
  it("says whether a value is available, sold out or doesn't exist with the current options", () => {
    const selection = { Glaze: "Ash", Size: "Large" };
    expect(valueState(variants, selection, "Glaze", "Moss")).toBe("available");
    expect(valueState(variants, selection, "Size", "Small")).toBe("sold-out");
    expect(valueState(variants, { Glaze: "Moss", Size: "Large" }, "Size", "Small")).toBe("unavailable");
  });
});

describe("selectValue", () => {
  it("keeps the other options when the combination exists", () => {
    expect(selectValue(variants, { Glaze: "Ash", Size: "Large" }, "Glaze", "Moss")).toEqual({
      Glaze: "Moss",
      Size: "Large",
    });
  });

  it("moves to the closest existing variant when it doesn't", () => {
    expect(selectValue(variants, { Glaze: "Ash", Size: "Small" }, "Glaze", "Moss")).toEqual({
      Glaze: "Moss",
      Size: "Large",
    });
  });
});

describe("stock messaging", () => {
  it("labels in stock, low and sold out", () => {
    expect(stockLabel(stockLevel({ stock: 12, lowStockThreshold: 5 }))).toBe(
      "In stock, ships in 1–2 working days",
    );
    expect(stockLabel(stockLevel({ stock: 3, lowStockThreshold: 5 }))).toBe("Only 3 left");
    expect(stockLabel(stockLevel({ stock: 0, lowStockThreshold: 5 }))).toBe("Out of stock");
  });
});
