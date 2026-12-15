import { describe, expect, it } from "vitest";

import { isBot, isVisitorId, optedOut } from "./visitor";

describe("visitor helpers", () => {
  it("accepts only v4 UUIDs as visitor ids", () => {
    expect(isVisitorId("1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f")).toBe(true);
    expect(isVisitorId("not-an-id")).toBe(false);
    expect(isVisitorId(undefined)).toBe(false);
  });

  it("honors Global Privacy Control and Do Not Track", () => {
    expect(optedOut(new Headers({ "sec-gpc": "1" }))).toBe(true);
    expect(optedOut(new Headers({ dnt: "1" }))).toBe(true);
    expect(optedOut(new Headers({ dnt: "0" }))).toBe(false);
  });

  it("skips crawlers and empty user agents", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot(null)).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0")).toBe(false);
  });
});
