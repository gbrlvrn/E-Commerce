import { describe, expect, it } from "vitest";

import { canTransition, isTerminal, nextStatuses, orderStatuses } from "./status";

describe("order status machine", () => {
  it("follows the happy path one step at a time", () => {
    expect(canTransition("PENDING", "PAID")).toBe(true);
    expect(canTransition("PAID", "FULFILLED")).toBe(true);
    expect(canTransition("FULFILLED", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
  });

  it("blocks skipping steps and going backwards", () => {
    expect(canTransition("PENDING", "SHIPPED")).toBe(false);
    expect(canTransition("DELIVERED", "SHIPPED")).toBe(false);
    expect(canTransition("PAID", "PENDING")).toBe(false);
  });

  it("only refunds orders that were paid, and can't cancel once shipped", () => {
    expect(canTransition("PENDING", "REFUNDED")).toBe(false);
    expect(canTransition("DELIVERED", "REFUNDED")).toBe(true);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
  });

  it("ends at cancelled and refunded", () => {
    expect(orderStatuses.filter(isTerminal)).toEqual(["CANCELLED", "REFUNDED"]);
    expect(nextStatuses("REFUNDED")).toEqual([]);
  });
});
