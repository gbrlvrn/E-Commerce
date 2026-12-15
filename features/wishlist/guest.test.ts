import { describe, expect, it } from "vitest";

import { MAX_WISHLIST, parseGuestWishlist, toggleId } from "./guest";

const a = "8f1f0c5e-3b8e-4d7a-9d2c-1a2b3c4d5e6f";
const b = "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f";

describe("parseGuestWishlist", () => {
  it("keeps valid, unique ids in order", () => {
    expect(parseGuestWishlist(JSON.stringify([a, b, a, "nope", 4]))).toEqual([a, b]);
  });

  it("treats missing or corrupted storage as empty", () => {
    expect(parseGuestWishlist(null)).toEqual([]);
    expect(parseGuestWishlist("{not json")).toEqual([]);
    expect(parseGuestWishlist(JSON.stringify({ a }))).toEqual([]);
  });
});

describe("toggleId", () => {
  it("adds to the front without duplicates and removes", () => {
    expect(toggleId([b], a, true)).toEqual([a, b]);
    expect(toggleId([a, b], a, true)).toEqual([a, b]);
    expect(toggleId([a, b], a, false)).toEqual([b]);
  });

  it("caps the list", () => {
    const many = Array.from(
      { length: MAX_WISHLIST },
      (_, index) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    );
    expect(toggleId(many, a, true)).toHaveLength(MAX_WISHLIST);
  });
});
