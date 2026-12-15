import { describe, expect, it } from "vitest";

import { canRefund, nextStatuses, timestampFor, transitionError } from "./workflow";

describe("order workflow", () => {
  it("moves forward one step at a time", () => {
    expect(nextStatuses("PAID")).toEqual(["FULFILLED"]);
    expect(nextStatuses("FULFILLED")).toEqual(["SHIPPED"]);
    expect(nextStatuses("SHIPPED")).toEqual(["DELIVERED"]);
    expect(nextStatuses("DELIVERED")).toEqual([]);
  });

  it("blocks skipping steps and moving backwards", () => {
    expect(transitionError({ from: "PAID", to: "DELIVERED" })).toMatch(/can’t go from paid to delivered/);
    expect(transitionError({ from: "SHIPPED", to: "PAID" })).not.toBeNull();
  });

  it("never lets staff mark an order paid", () => {
    expect(transitionError({ from: "PENDING", to: "PAID" })).toMatch(/Stripe/);
  });

  it("cancels only unpaid orders and sends paid ones to refunds", () => {
    expect(transitionError({ from: "PENDING", to: "CANCELLED" })).toBeNull();
    expect(transitionError({ from: "PAID", to: "CANCELLED" })).toMatch(/Refund it instead/);
    expect(transitionError({ from: "PAID", to: "REFUNDED" })).toMatch(/Use Refund/);
  });

  it("needs a carrier and tracking number to ship", () => {
    expect(transitionError({ from: "FULFILLED", to: "SHIPPED" })).toMatch(/tracking number/);
    expect(
      transitionError({ from: "FULFILLED", to: "SHIPPED", carrier: "LBC", trackingNumber: "LBC1" }),
    ).toBeNull();
  });

  it("refunds paid orders only", () => {
    expect(canRefund("DELIVERED")).toBe(true);
    expect(canRefund("PENDING")).toBe(false);
    expect(canRefund("REFUNDED")).toBe(false);
  });

  it("maps statuses to their timestamp columns", () => {
    expect(timestampFor("SHIPPED")).toBe("shippedAt");
    expect(timestampFor("FULFILLED")).toBeNull();
  });
});
