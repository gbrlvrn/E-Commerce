/**
 * The guest cart lives in a cookie so the server can read it: /cart and
 * /checkout render without JavaScript, and nothing is stored for visitors who
 * never buy. The value is signed (HMAC-SHA256) so it can't be edited by hand,
 * though it holds nothing secret or trusted: prices and stock are always
 * re-read from the database.
 *
 * Format: base64url(JSON [[variantId, quantity], ...]) + "." + base64url(signature)
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

import { type CartLineInput, MAX_LINES, MAX_QUANTITY } from "./lines";

export const GUEST_CART_COOKIE = "nc_cart";
/** 30 days, refreshed on every change. */
export const GUEST_CART_MAX_AGE = 60 * 60 * 24 * 30;

const payloadSchema = z.array(z.tuple([z.uuid(), z.number().int().min(1).max(MAX_QUANTITY)])).max(MAX_LINES);

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(`guest-cart:${payload}`).digest("base64url");
}

export function encodeGuestCart(lines: CartLineInput[], secret: string): string {
  const payload = Buffer.from(
    JSON.stringify(lines.slice(0, MAX_LINES).map((line) => [line.variantId, line.quantity])),
  ).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the lines, or an empty cart for a missing, tampered or malformed cookie. */
export function decodeGuestCart(value: string | undefined, secret: string): CartLineInput[] {
  if (!value) return [];
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return [];
  const expected = Buffer.from(sign(payload, secret));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return [];
  try {
    const parsed = payloadSchema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
    return parsed.success ? parsed.data.map(([variantId, quantity]) => ({ variantId, quantity })) : [];
  } catch {
    return [];
  }
}
