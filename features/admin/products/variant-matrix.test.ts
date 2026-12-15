import { describe, expect, it } from "vitest";

import { combinations, optionKey, skuFor, syncVariants, variantTitle } from "./variant-matrix";

const glaze = { name: "Glaze", values: ["Ash", "Moss"] };
const size = { name: "Size", values: ["Small", "Large"] };

describe("combinations", () => {
  it("multiplies option values in order", () => {
    expect(combinations([glaze, size])).toEqual([
      { Glaze: "Ash", Size: "Small" },
      { Glaze: "Ash", Size: "Large" },
      { Glaze: "Moss", Size: "Small" },
      { Glaze: "Moss", Size: "Large" },
    ]);
  });

  it("gives one empty combination without options", () => {
    expect(combinations([])).toEqual([{}]);
  });
});

describe("variant naming", () => {
  it("titles and keys ignore object key order", () => {
    const names = ["Glaze", "Size"];
    expect(variantTitle({ Size: "Large", Glaze: "Ash" }, names)).toBe("Ash / Large");
    expect(optionKey({ Size: "Large", Glaze: "Ash" }, names)).toBe(
      optionKey({ Glaze: "Ash", Size: "Large" }, names),
    );
    expect(variantTitle({}, [])).toBe("Default");
  });

  it("builds house-style SKUs", () => {
    expect(skuFor("Serving Platter", ["Chalk", "Medium"])).toBe("NC-PLA-CHA-MED");
    expect(skuFor("Mug", ["Ash"])).toBe("NC-MUG-ASH");
    expect(skuFor("Bowl", ["350 ml"])).toBe("NC-BOW-350");
    expect(skuFor("  ", [])).toBe("NC-ITEM");
  });
});

describe("syncVariants", () => {
  it("keeps rows whose combination survives and makes the rest", () => {
    const current = [
      { id: "a", options: { Glaze: "Ash" }, price: "1200" },
      { id: "b", options: { Glaze: "Clay" }, price: "1300" },
    ];
    const next = syncVariants([glaze], current, (options) => ({ id: "new", options, price: "1200" }));
    expect(next.map((row) => row.id)).toEqual(["a", "new"]);
    expect(next[1]?.options).toEqual({ Glaze: "Moss" });
  });

  it("rebuilds every row when a second option is added", () => {
    const current = [{ id: "a", options: { Glaze: "Ash" } }];
    const next = syncVariants([glaze, size], current, (options) => ({ id: "new", options }));
    expect(next).toHaveLength(4);
    expect(next.every((row) => row.id === "new")).toBe(true);
  });
});
