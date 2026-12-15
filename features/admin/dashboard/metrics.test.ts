import { describe, expect, it } from "vitest";

import {
  averageOrderValue,
  change,
  conversionRate,
  fillDays,
  manilaDay,
  parseRange,
  periods,
} from "./metrics";

describe("periods", () => {
  // 2026-12-12 09:30 in Manila.
  const now = new Date("2026-12-12T01:30:00Z");

  it("covers the last N Manila days, today included", () => {
    const { current } = periods(7, now);
    expect(current.from).toBe("2026-12-06");
    expect(current.to).toBe("2026-12-12");
    expect(current.start.toISOString()).toBe("2026-12-05T16:00:00.000Z");
    expect(current.end).toBe(now);
  });

  it("compares with the same length before, cut at the same time of day", () => {
    const { previous } = periods(7, now);
    expect(previous.from).toBe("2026-11-29");
    expect(previous.to).toBe("2026-12-05");
    expect(previous.end.toISOString()).toBe("2026-12-05T01:30:00.000Z");
  });

  it("uses Manila dates near midnight UTC", () => {
    expect(manilaDay(new Date("2026-12-11T17:00:00Z"))).toBe("2026-12-12");
  });
});

describe("change", () => {
  it("is fractional, and null with nothing to compare", () => {
    expect(change(120, 100)).toBeCloseTo(0.2);
    expect(change(80, 100)).toBeCloseTo(-0.2);
    expect(change(5, 0)).toBeNull();
    expect(change(0, 0)).toBe(0);
  });
});

describe("fillDays", () => {
  it("adds zero days, across a month end", () => {
    expect(fillDays("2026-11-29", "2026-12-01", new Map([["2026-11-30", 5]]))).toEqual([
      { day: "2026-11-29", value: 0 },
      { day: "2026-11-30", value: 5 },
      { day: "2026-12-01", value: 0 },
    ]);
  });
});

describe("ratios", () => {
  it("handles empty periods", () => {
    expect(averageOrderValue(0, 0)).toBe(0);
    expect(averageOrderValue(1000, 3)).toBe(333);
    expect(conversionRate(3, 0)).toBeNull();
    expect(conversionRate(3, 150)).toBeCloseTo(0.02);
  });

  it("parses only known ranges", () => {
    expect(parseRange("90")).toBe(90);
    expect(parseRange("365")).toBe(30);
    expect(parseRange(undefined)).toBe(30);
  });
});
