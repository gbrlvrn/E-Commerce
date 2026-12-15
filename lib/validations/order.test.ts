import { describe, expect, it } from "vitest";

import { refundSchema, trackingSchema } from "./order";

describe("trackingSchema", () => {
  it("strips spaces and uppercases", () => {
    expect(trackingSchema.parse({ carrier: "LBC", trackingNumber: " lbc 1234 5678 " }).trackingNumber).toBe(
      "LBC12345678",
    );
  });

  it("rejects unknown carriers and odd characters", () => {
    expect(trackingSchema.safeParse({ carrier: "DHL", trackingNumber: "LBC12345678" }).success).toBe(false);
    expect(trackingSchema.safeParse({ carrier: "LBC", trackingNumber: "LBC#1234" }).success).toBe(false);
    expect(trackingSchema.safeParse({ carrier: "LBC", trackingNumber: "LB1" }).success).toBe(false);
  });
});

describe("refundSchema", () => {
  it("needs a short reason", () => {
    expect(refundSchema.safeParse({ number: "NC-10001", reason: "no", restock: true }).success).toBe(false);
    expect(
      refundSchema.safeParse({ number: "NC-10001", reason: "Cracked in transit", restock: false }).success,
    ).toBe(true);
  });

  it("only accepts order numbers", () => {
    expect(refundSchema.safeParse({ number: "1 OR 1=1", reason: "Cracked", restock: false }).success).toBe(
      false,
    );
  });
});
