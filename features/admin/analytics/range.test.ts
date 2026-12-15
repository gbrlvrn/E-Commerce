import { describe, expect, it } from "vitest";

import { bucketOf, bucketsBetween, granularityFor, parseAnalyticsRange } from "./range";

// 2026-12-12 10:00 in Manila.
const now = new Date("2026-12-12T02:00:00Z");

describe("parseAnalyticsRange", () => {
  it("defaults to the last 30 days with the 30 before as the comparison", () => {
    const range = parseAnalyticsRange({}, now);
    expect(range).toMatchObject({
      from: "2026-11-13",
      to: "2026-12-12",
      days: 30,
      preset: "30d",
      error: null,
    });
    expect(range.previous).toEqual({ from: "2026-10-14", to: "2026-11-12" });
  });

  it("supports presets, including year to date", () => {
    expect(parseAnalyticsRange({ range: "7d" }, now)).toMatchObject({
      from: "2026-12-06",
      granularity: "day",
    });
    expect(parseAnalyticsRange({ range: "ytd" }, now)).toMatchObject({
      from: "2026-01-01",
      granularity: "month",
    });
    expect(parseAnalyticsRange({ range: "90d" }, now).granularity).toBe("week");
  });

  it("accepts a valid custom range", () => {
    const range = parseAnalyticsRange({ from: "2026-02-01", to: "2026-02-28" }, now);
    expect(range).toMatchObject({ preset: null, days: 28, error: null });
    expect(range.previous).toEqual({ from: "2026-01-04", to: "2026-01-31" });
  });

  it("falls back to 30 days and explains bad custom ranges", () => {
    expect(parseAnalyticsRange({ from: "2026-03-01", to: "2026-02-01" }, now).error).toMatch(/on or before/);
    expect(parseAnalyticsRange({ from: "2026-12-01", to: "2026-12-31" }, now).error).toMatch(/future/);
    expect(parseAnalyticsRange({ from: "2026-02-30", to: "2026-03-01" }, now).error).toMatch(/both/);
    expect(parseAnalyticsRange({ from: "2020-01-01", to: "2026-01-01" }, now).error).toMatch(/two years/);
    expect(parseAnalyticsRange({ from: "2026-01-01" }, now)).toMatchObject({ preset: "30d" });
  });
});

describe("buckets", () => {
  it("picks a granularity from the length", () => {
    expect([granularityFor(31), granularityFor(32), granularityFor(184), granularityFor(185)]).toEqual([
      "day",
      "week",
      "week",
      "month",
    ]);
  });

  it("starts weeks on Monday and months on the 1st", () => {
    expect(bucketOf("2026-12-13", "week")).toBe("2026-12-07"); // Sunday
    expect(bucketOf("2026-12-07", "week")).toBe("2026-12-07"); // Monday
    expect(bucketOf("2026-12-13", "month")).toBe("2026-12-01");
  });

  it("lists every bucket, across month ends", () => {
    expect(bucketsBetween({ from: "2026-01-31", to: "2026-04-02" }, "month")).toEqual([
      "2026-01-01",
      "2026-02-01",
      "2026-03-01",
      "2026-04-01",
    ]);
    expect(bucketsBetween({ from: "2026-12-01", to: "2026-12-14" }, "week")).toEqual([
      "2026-11-30",
      "2026-12-07",
      "2026-12-14",
    ]);
  });
});
