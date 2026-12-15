import { describe, expect, it } from "vitest";

import { emailSchema, nameSchema, passwordSchema, passwordStrength } from "./common";

describe("emailSchema", () => {
  it("trims and lowercases", () => {
    expect(emailSchema.parse("  Ana@Example.COM ")).toBe("ana@example.com");
  });

  it("rejects malformed addresses with a fixable message", () => {
    const result = emailSchema.safeParse("ana@");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Enter an email address like name@example.com");
  });

  it("rejects addresses over 254 characters", () => {
    expect(emailSchema.safeParse(`${"a".repeat(250)}@x.co`).success).toBe(false);
  });
});

describe("passwordSchema", () => {
  it.each([
    ["short1", "Use at least 8 characters"],
    ["onlyletters", "Include at least one number"],
    ["12345678", "Include at least one letter"],
  ])("rejects %s", (password, message) => {
    const result = passwordSchema.safeParse(password);
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toContain(message);
  });

  it("accepts a letter-and-number password within 8 to 72 characters", () => {
    expect(passwordSchema.safeParse("clay2026kiln").success).toBe(true);
    expect(passwordSchema.safeParse(`a1${"x".repeat(71)}`).success).toBe(false);
  });
});

describe("nameSchema", () => {
  it("collapses whitespace and accepts Unicode letters, hyphens and apostrophes", () => {
    expect(nameSchema.parse("  María   José O'Neil-Santos ")).toBe("María José O'Neil-Santos");
  });

  it("rejects digits and symbols", () => {
    expect(nameSchema.safeParse("R2-D2").success).toBe(false);
  });

  it("enforces 2 to 60 characters", () => {
    expect(nameSchema.safeParse("A").success).toBe(false);
    expect(nameSchema.safeParse("A".repeat(61)).success).toBe(false);
  });
});

describe("passwordStrength", () => {
  it("scores from 0 to 4", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("abc")).toBe(0);
    expect(passwordStrength("abcdefgh")).toBe(1);
    expect(passwordStrength("abcdefg1")).toBe(2);
    expect(passwordStrength("Abcdefgh1234")).toBe(4);
  });
});
