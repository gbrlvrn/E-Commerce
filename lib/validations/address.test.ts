import { describe, expect, it } from "vitest";

import { addressSchema, formatPhone, phoneSchema } from "./address";

const valid = {
  label: " Home ",
  fullName: "Ana  Reyes",
  phone: "0917 123 4567",
  line1: "12   Mabini St",
  line2: "",
  city: "Quezon City",
  province: "Metro Manila",
  postalCode: "1100",
  country: "PH" as const,
};

describe("phoneSchema", () => {
  it.each(["09171234567", "0917 123 4567", "+63 917 123 4567", "+639171234567"])(
    "stores %s as E.164",
    (input) => {
      expect(phoneSchema.parse(input)).toBe("+639171234567");
    },
  );

  it("rejects numbers that aren't Philippine or aren't complete", () => {
    expect(phoneSchema.safeParse("12345").success).toBe(false);
    expect(phoneSchema.safeParse("+1 415 555 0100").success).toBe(false);
    expect(phoneSchema.safeParse("").error?.issues[0]?.message).toBe("Enter a phone number for the courier");
  });

  it("formats for display", () => {
    expect(formatPhone("+639171234567")).toBe("+63 917 123 4567");
  });
});

describe("addressSchema", () => {
  it("normalises whitespace and the phone number", () => {
    expect(addressSchema.parse(valid)).toMatchObject({
      label: "Home",
      fullName: "Ana Reyes",
      phone: "+639171234567",
      line1: "12 Mabini St",
      line2: "",
    });
  });

  it("requires a 4-digit postal code and a street line under 100 characters", () => {
    const result = addressSchema.safeParse({ ...valid, postalCode: "110", line1: "x".repeat(101) });
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["postalCode", "line1"]));
  });

  it("only accepts countries the shop ships to", () => {
    expect(addressSchema.safeParse({ ...valid, country: "US" }).success).toBe(false);
  });
});
