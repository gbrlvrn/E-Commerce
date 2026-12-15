import { describe, expect, it } from "vitest";

import { formatMoney, toCents } from "./money";

describe("formatMoney", () => {
  it("formats integer cents as pesos by default", () => {
    expect(formatMoney(125_050)).toBe("₱1,250.50");
    expect(formatMoney(0)).toBe("₱0.00");
  });

  it("supports other currencies", () => {
    expect(formatMoney(1999, "USD", "en-US")).toBe("$19.99");
  });

  it("refuses non-integer input so float money bugs surface early", () => {
    expect(() => formatMoney(12.5)).toThrow(TypeError);
  });
});

describe("toCents", () => {
  it("parses typed amounts without float drift", () => {
    expect(toCents("1,250.50")).toBe(125_050);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents("₱ 89.99")).toBe(8999);
  });

  it("rejects text that is not a number", () => {
    expect(() => toCents("abc")).toThrow(TypeError);
  });
});
