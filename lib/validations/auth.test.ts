import { describe, expect, it } from "vitest";

import { registerFormSchema, registerSchema, resetPasswordFormSchema, signInSchema } from "./auth";

describe("auth schemas", () => {
  it("accepts a valid sign-up and normalises the email", () => {
    const parsed = registerSchema.parse({
      name: "Mika Santos",
      email: " Mika@Example.com ",
      password: "kilnfired99",
    });
    expect(parsed.email).toBe("mika@example.com");
  });

  it("rejects a weak sign-up password on the server schema", () => {
    expect(
      registerSchema.safeParse({ name: "Mika Santos", email: "mika@example.com", password: "short" }).success,
    ).toBe(false);
  });

  it("ignores fields the client isn't allowed to set, like role", () => {
    const parsed = registerSchema.parse({
      name: "Mika Santos",
      email: "mika@example.com",
      password: "kilnfired99",
      role: "ADMIN",
    });
    expect(parsed).not.toHaveProperty("role");
  });

  it("flags a mismatched confirmation on the confirm field", () => {
    const result = registerFormSchema.safeParse({
      name: "Mika Santos",
      email: "mika@example.com",
      password: "kilnfired99",
      confirmPassword: "kilnfired98",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });

  it("doesn't apply new-password rules at sign-in", () => {
    expect(signInSchema.safeParse({ email: "mika@example.com", password: "old" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "mika@example.com", password: "" }).success).toBe(false);
  });

  it("requires matching new passwords on reset", () => {
    expect(
      resetPasswordFormSchema.safeParse({ newPassword: "glazedbowl7", confirmPassword: "glazedbowl7" })
        .success,
    ).toBe(true);
    expect(
      resetPasswordFormSchema.safeParse({ newPassword: "glazedbowl7", confirmPassword: "glazedbowl" })
        .success,
    ).toBe(false);
  });
});
