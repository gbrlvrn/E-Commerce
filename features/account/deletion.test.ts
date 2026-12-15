import { describe, expect, it } from "vitest";

import { changePasswordFormSchema } from "@/lib/validations/auth";

import { accountLock, confirmsDeletion } from "./deletion";

describe("accountLock", () => {
  it("locks the shared demo accounts against every change", () => {
    expect(accountLock({ email: "customer@demo.com", role: "CUSTOMER" }, "credentials")).toBe("demo");
    expect(accountLock({ email: "customer@demo.com", role: "CUSTOMER" }, "delete")).toBe("demo");
  });

  it("keeps staff from deleting themselves here but lets them change their password", () => {
    expect(accountLock({ email: "kim@nordandclay.ph", role: "STAFF" }, "delete")).toBe("staff");
    expect(accountLock({ email: "kim@nordandclay.ph", role: "ADMIN" }, "credentials")).toBeNull();
  });

  it("lets customers delete their own account", () => {
    expect(accountLock({ email: "ana@example.com", role: "CUSTOMER" }, "delete")).toBeNull();
  });
});

describe("confirmsDeletion", () => {
  it("matches the email regardless of case and surrounding spaces", () => {
    expect(confirmsDeletion("  Ana@Example.com ", "ana@example.com")).toBe(true);
    expect(confirmsDeletion("ana@example.co", "ana@example.com")).toBe(false);
  });
});

describe("changePasswordFormSchema", () => {
  const valid = { currentPassword: "oldpass1", newPassword: "newpass22", confirmPassword: "newpass22" };

  it("requires the confirmation to match and the password to change", () => {
    expect(changePasswordFormSchema.safeParse(valid).success).toBe(true);
    const mismatch = changePasswordFormSchema.safeParse({ ...valid, confirmPassword: "newpass23" });
    expect(mismatch.error?.issues[0]?.path).toEqual(["confirmPassword"]);
    const same = changePasswordFormSchema.safeParse({
      ...valid,
      newPassword: "oldpass1",
      confirmPassword: "oldpass1",
    });
    expect(same.error?.issues[0]?.message).toBe("Choose a password you haven’t been using");
  });
});
