import { formatMoney } from "@/lib/money";

import { addLine, type CartLineInput, MAX_LINES } from "../cart/lines";

export interface ReorderItem {
  variantId: string | null;
  productName: string;
  variantTitle: string;
  unitPriceCents: number;
  quantity: number;
}

export interface ReorderAvailability {
  stock: number;
  unitPriceCents: number;
}

export interface ReorderPlan {
  lines: CartLineInput[];
  /** Pieces added, counting quantities. */
  added: number;
  /** One sentence per item that didn't go in as ordered. */
  notes: string[];
}

const named = (item: ReorderItem) =>
  item.variantTitle && item.variantTitle !== "Default"
    ? `${item.productName} (${item.variantTitle})`
    : item.productName;

/**
 * Puts a past order back in the cart at today's prices: skips what can't be
 * bought, caps each line at the stock left after what's already in the cart,
 * and explains every difference from the original order.
 */
export function planReorder(
  items: ReorderItem[],
  available: Map<string, ReorderAvailability>,
  cart: CartLineInput[],
): ReorderPlan {
  let lines = cart;
  let added = 0;
  const notes: string[] = [];

  for (const item of items) {
    const name = named(item);
    const variant = item.variantId ? available.get(item.variantId) : undefined;
    if (!item.variantId || !variant) {
      notes.push(`${name} isn’t sold any more.`);
      continue;
    }
    if (variant.stock <= 0) {
      notes.push(`${name} is sold out.`);
      continue;
    }

    const inCart = lines.find((line) => line.variantId === item.variantId)?.quantity ?? 0;
    const room = Math.max(0, variant.stock - inCart);
    if (room === 0) {
      notes.push(`Your cart already has all ${variant.stock} ${name} we have.`);
      continue;
    }
    if (lines.length >= MAX_LINES && inCart === 0) {
      notes.push(`Your cart is full, so ${name} wasn’t added.`);
      continue;
    }

    const quantity = Math.min(item.quantity, room);
    lines = addLine(lines, item.variantId, quantity);
    added += quantity;
    if (quantity < item.quantity) notes.push(`Only ${quantity} ${name} left, so we added ${quantity}.`);
    if (variant.unitPriceCents !== item.unitPriceCents) {
      notes.push(
        `${name} is now ${formatMoney(variant.unitPriceCents)} (you paid ${formatMoney(item.unitPriceCents)}).`,
      );
    }
  }

  return { lines, added, notes };
}
