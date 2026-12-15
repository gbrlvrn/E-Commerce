import { describe, expect, it } from "vitest";

import { adjustFormSchema, applyAdjustment } from "./inventory";

describe("applyAdjustment", () => {
  it("sets, adds and removes", () => {
    expect(applyAdjustment(5, "set", 12)).toBe(12);
    expect(applyAdjustment(5, "add", 3)).toBe(8);
    expect(applyAdjustment(5, "remove", 2)).toBe(3);
    expect(applyAdjustment(1, "remove", 2)).toBe(-1);
  });
});

describe("adjustFormSchema", () => {
  const valid = { mode: "add", quantity: "4", reason: "RESTOCK", note: "  New kiln batch " } as const;

  it("parses quantities and trims notes", () => {
    expect(adjustFormSchema.parse(valid)).toEqual({
      mode: "add",
      quantity: 4,
      reason: "RESTOCK",
      note: "New kiln batch",
    });
    expect(adjustFormSchema.parse({ ...valid, note: "" }).note).toBeNull();
  });

  it("requires a reason", () => {
    const result = adjustFormSchema.safeParse({ ...valid, reason: undefined });
    expect(result.error?.issues[0]?.message).toBe("Choose a reason for the change.");
    expect(adjustFormSchema.safeParse({ ...valid, reason: "ORDER" }).success).toBe(false);
  });

  it("rejects empty or negative changes but allows setting to zero", () => {
    expect(adjustFormSchema.safeParse({ ...valid, quantity: "0" }).success).toBe(false);
    expect(adjustFormSchema.safeParse({ ...valid, quantity: "-2" }).success).toBe(false);
    expect(adjustFormSchema.safeParse({ ...valid, quantity: "1.5" }).success).toBe(false);
    expect(adjustFormSchema.safeParse({ ...valid, mode: "set", quantity: "0" }).success).toBe(true);
  });
});
