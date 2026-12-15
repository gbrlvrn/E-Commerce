/**
 * Cart lines as stored: variant and quantity only, never prices. Prices and
 * stock are always read fresh from the database when the cart is shown.
 */

export interface CartLineInput {
  variantId: string;
  quantity: number;
}

export const MAX_LINES = 30;
export const MAX_QUANTITY = 99;

const clampQuantity = (quantity: number) => Math.max(0, Math.min(MAX_QUANTITY, Math.trunc(quantity)));

/** Adds to an existing line or appends a new one. */
export function addLine(lines: CartLineInput[], variantId: string, quantity: number): CartLineInput[] {
  const existing = lines.find((line) => line.variantId === variantId);
  if (existing) return setLineQuantity(lines, variantId, existing.quantity + quantity);
  if (lines.length >= MAX_LINES) return lines;
  const next = clampQuantity(quantity);
  return next > 0 ? [...lines, { variantId, quantity: next }] : lines;
}

/** Sets a line's quantity; zero removes it. */
export function setLineQuantity(
  lines: CartLineInput[],
  variantId: string,
  quantity: number,
): CartLineInput[] {
  const next = clampQuantity(quantity);
  return next === 0
    ? lines.filter((line) => line.variantId !== variantId)
    : lines.map((line) => (line.variantId === variantId ? { ...line, quantity: next } : line));
}

/** Folds a guest cart into a customer's cart on sign-in: quantities add up. */
export function mergeLines(into: CartLineInput[], incoming: CartLineInput[]): CartLineInput[] {
  return incoming.reduce((lines, line) => addLine(lines, line.variantId, line.quantity), into);
}

export interface StockChange {
  variantId: string;
  from: number;
  /** 0 means the line was removed: sold out or no longer for sale. */
  to: number;
}

/**
 * Caps each line at what is in stock. `available` maps variant id to stock;
 * a variant missing from it is no longer for sale and is removed.
 */
export function clampToStock(
  lines: CartLineInput[],
  available: ReadonlyMap<string, number>,
): { lines: CartLineInput[]; changes: StockChange[] } {
  const changes: StockChange[] = [];
  const kept: CartLineInput[] = [];
  for (const line of lines) {
    const stock = Math.max(0, available.get(line.variantId) ?? 0);
    const quantity = Math.min(line.quantity, stock);
    if (quantity !== line.quantity)
      changes.push({ variantId: line.variantId, from: line.quantity, to: quantity });
    if (quantity > 0) kept.push({ variantId: line.variantId, quantity });
  }
  return { lines: kept, changes };
}
