import { describe, expect, it } from "vitest";

import { eventLabel, orderProgress, type OrderTimelineEvent } from "./timeline";

const placed = new Date("2026-11-01T02:00:00Z");
const at = (day: number) => new Date(`2026-11-0${day}T02:00:00Z`);
const status = (toStatus: OrderTimelineEvent["toStatus"], day: number): OrderTimelineEvent => ({
  id: `${toStatus}-${day}`,
  type: "STATUS_CHANGED",
  toStatus,
  message: null,
  createdAt: at(day),
});

describe("orderProgress", () => {
  it("marks steps before the current status done and dates them from events", () => {
    const { steps } = orderProgress("SHIPPED", placed, [
      status("PAID", 1),
      status("FULFILLED", 2),
      status("SHIPPED", 3),
    ]);
    expect(steps?.map((step) => step.state)).toEqual(["done", "done", "done", "current", "upcoming"]);
    expect(steps?.[2]?.at).toEqual(at(2));
    expect(steps?.[4]?.at).toBeNull();
  });

  it("treats an unpaid order as placed", () => {
    const { steps } = orderProgress("PENDING", placed, []);
    expect(steps?.[0]).toMatchObject({ state: "current", at: placed });
  });

  it("replaces the bar for cancelled and refunded orders and says how far they got", () => {
    expect(orderProgress("CANCELLED", placed, [status("PAID", 1), status("CANCELLED", 2)])).toEqual({
      steps: null,
      endedAfter: "paid",
    });
    expect(orderProgress("REFUNDED", placed, []).endedAfter).toBe("placed");
  });
});

describe("eventLabel", () => {
  it("prefers the stored message", () => {
    expect(eventLabel({ ...status("SHIPPED", 3), message: "Ninja Van NV123" })).toBe("Ninja Van NV123");
  });

  it("falls back to a label per status", () => {
    expect(eventLabel(status("SHIPPED", 3))).toBe("Handed to the courier");
  });
});
