/**
 * A guest's wishlist lives in localStorage as a list of product ids, newest
 * first. It holds ids only, so prices and availability are always read fresh,
 * and it merges into the account on sign-in.
 */

export const GUEST_WISHLIST_KEY = "nc_wishlist";
export const MAX_WISHLIST = 100;

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads stored JSON defensively: anything malformed becomes an empty list. */
export function parseGuestWishlist(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const ids = value.filter((id): id is string => typeof id === "string" && uuid.test(id));
    return [...new Set(ids)].slice(0, MAX_WISHLIST);
  } catch {
    return [];
  }
}

/** Adds (to the front) or removes a product id. */
export function toggleId(ids: readonly string[], productId: string, saved: boolean): string[] {
  const without = ids.filter((id) => id !== productId);
  return saved ? [productId, ...without].slice(0, MAX_WISHLIST) : without;
}
