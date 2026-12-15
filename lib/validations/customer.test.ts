import { describe, expect, it } from "vitest";

import { segmentsFor } from "@/features/admin/customers/segments";

import { mentionedStaff, tagSchema } from "./customer";

const now = new Date("2026-12-12T00:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);
const rules = { vipLifetimeValueCents: 2_000_000, atRiskDays: 90 };

describe("segmentsFor", () => {
  it("marks VIPs strictly above the threshold", () => {
    const base = { orderCount: 3, lastOrderAt: daysAgo(10), createdAt: daysAgo(400) };
    expect(segmentsFor({ ...base, lifetimeValueCents: 2_000_001 }, rules, now)).toEqual(["vip"]);
    expect(segmentsFor({ ...base, lifetimeValueCents: 2_000_000 }, rules, now)).toEqual([]);
  });

  it("marks past buyers at risk after the set number of days, never people who haven't ordered", () => {
    const base = { lifetimeValueCents: 5000, orderCount: 1, createdAt: daysAgo(400) };
    expect(segmentsFor({ ...base, lastOrderAt: daysAgo(91) }, rules, now)).toEqual(["at-risk"]);
    expect(segmentsFor({ ...base, lastOrderAt: daysAgo(89) }, rules, now)).toEqual([]);
    expect(
      segmentsFor(
        { lifetimeValueCents: 0, orderCount: 0, lastOrderAt: null, createdAt: daysAgo(400) },
        rules,
        now,
      ),
    ).toEqual([]);
  });

  it("marks accounts from the last 30 days as new", () => {
    const customer = { lifetimeValueCents: 0, orderCount: 0, lastOrderAt: null, createdAt: daysAgo(30) };
    expect(segmentsFor(customer, rules, now)).toEqual(["new"]);
    expect(segmentsFor({ ...customer, createdAt: daysAgo(31) }, rules, now)).toEqual([]);
  });
});

describe("tagSchema", () => {
  it("normalizes spacing and rejects symbols", () => {
    expect(tagSchema.parse("  gift   buyer ")).toBe("gift buyer");
    expect(tagSchema.safeParse("vip!").success).toBe(false);
    expect(tagSchema.safeParse("a").success).toBe(false);
    expect(tagSchema.parse("Café-owner")).toBe("Café-owner");
  });
});

describe("mentionedStaff", () => {
  const staff = [
    { id: "a", name: "Mara Reyes" },
    { id: "b", name: "Paolo Cruz" },
    { id: "c", name: "Paolo" },
  ];

  it("finds full-name mentions in any case", () => {
    expect(mentionedStaff("@mara reyes please call back", staff).map((m) => m.id)).toEqual(["a"]);
  });

  it("doesn't match a shorter name inside a longer one", () => {
    expect(mentionedStaff("Ask @Paolo Cruz.", staff).map((m) => m.id)).toEqual(["b"]);
    expect(mentionedStaff("Ask @Paolo, thanks", staff).map((m) => m.id)).toEqual(["c"]);
  });

  it("ignores emails and names without @", () => {
    expect(mentionedStaff("mail paolo@mara reyes.com or Mara Reyes", staff)).toEqual([]);
  });
});
