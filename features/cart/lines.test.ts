import { describe, expect, it } from "vitest";

import { addLine, clampToStock, MAX_QUANTITY, mergeLines, setLineQuantity } from "./lines";

const a = "00000000-0000-4000-8000-00000000000a";
const b = "00000000-0000-4000-8000-00000000000b";

describe("cart lines", () => {
  it("adds to an existing line instead of duplicating it", () => {
    expect(addLine([{ variantId: a, quantity: 1 }], a, 2)).toEqual([{ variantId: a, quantity: 3 }]);
  });

  it("caps quantities and removes a line set to zero", () => {
    expect(addLine([], a, 500)).toEqual([{ variantId: a, quantity: MAX_QUANTITY }]);
    expect(setLineQuantity([{ variantId: a, quantity: 2 }], a, 0)).toEqual([]);
  });

  it("merges a guest cart into a customer cart by adding quantities", () => {
    expect(
      mergeLines(
        [{ variantId: a, quantity: 1 }],
        [
          { variantId: a, quantity: 2 },
          { variantId: b, quantity: 1 },
        ],
      ),
    ).toEqual([
      { variantId: a, quantity: 3 },
      { variantId: b, quantity: 1 },
    ]);
  });

  it("clamps to stock and reports what changed", () => {
    const result = clampToStock(
      [
        { variantId: a, quantity: 5 },
        { variantId: b, quantity: 1 },
      ],
      new Map([[a, 3]]),
    );
    expect(result.lines).toEqual([{ variantId: a, quantity: 3 }]);
    expect(result.changes).toEqual([
      { variantId: a, from: 5, to: 3 },
      { variantId: b, from: 1, to: 0 },
    ]);
  });
});
