import { describe, expect, it } from "vitest";

import { addRecentSearch } from "./recent-searches";

describe("addRecentSearch", () => {
  it("puts the newest first, trims and collapses spaces", () => {
    expect(addRecentSearch(["mug"], "  linen   napkins ")).toEqual(["linen napkins", "mug"]);
  });

  it("moves a repeated term to the front, ignoring case", () => {
    expect(addRecentSearch(["vase", "Mug"], "mug")).toEqual(["mug", "vase"]);
  });

  it("ignores one-letter terms and keeps five", () => {
    expect(addRecentSearch(["a"], "x")).toEqual(["a"]);
    expect(addRecentSearch(["1a", "2a", "3a", "4a", "5a"], "new")).toEqual(["new", "1a", "2a", "3a", "4a"]);
  });
});
