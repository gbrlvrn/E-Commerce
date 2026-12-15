// @vitest-environment node
import { describe, expect, it } from "vitest";

import { decodeGuestCart, encodeGuestCart } from "./guest-cookie";

const secret = "test-secret-that-is-at-least-32-characters";
const lines = [{ variantId: "00000000-0000-4000-8000-00000000000a", quantity: 2 }];

describe("guest cart cookie", () => {
  it("round-trips", () => {
    expect(decodeGuestCart(encodeGuestCart(lines, secret), secret)).toEqual(lines);
  });

  it("returns an empty cart when the value was edited or signed with another secret", () => {
    const value = encodeGuestCart(lines, secret);
    const [, signature] = value.split(".");
    const forged = `${Buffer.from(JSON.stringify([[lines[0]?.variantId, 99]])).toString("base64url")}.${signature}`;
    expect(decodeGuestCart(forged, secret)).toEqual([]);
    expect(decodeGuestCart(value, `${secret}-rotated`)).toEqual([]);
  });

  it("ignores missing or malformed values", () => {
    expect(decodeGuestCart(undefined, secret)).toEqual([]);
    expect(decodeGuestCart("garbage", secret)).toEqual([]);
  });
});
