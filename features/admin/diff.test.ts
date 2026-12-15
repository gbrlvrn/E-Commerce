import { describe, expect, it } from "vitest";

import { auditDiff } from "./diff";

describe("auditDiff", () => {
  it("keeps only changed keys", () => {
    expect(
      auditDiff({ name: "Mug", price: 100, tags: ["a"] }, { name: "Mug", price: 120, tags: ["a"] }),
    ).toEqual({
      before: { price: 100 },
      after: { price: 120 },
    });
  });

  it("treats added and removed keys as changes", () => {
    expect(auditDiff({ a: 1 }, { b: 2 })).toEqual({ before: { a: 1, b: null }, after: { a: null, b: 2 } });
  });

  it("returns null when nothing changed", () => {
    expect(auditDiff({ a: [1, 2] }, { a: [1, 2] })).toBeNull();
  });
});
