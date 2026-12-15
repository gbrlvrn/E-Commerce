"use client";

import { create } from "zustand";

import { lineTotal, priceCart } from "./pricing";
import type { CartView } from "./types";

/**
 * Client state for the cart UI only. The cart itself is owned by the server:
 * every action returns the freshly priced cart and it replaces `cart` here.
 * The one local change is the optimistic quantity, shown while the server
 * confirms and rolled back if it refuses.
 */
interface CartState {
  cart: CartView | null;
  open: boolean;
  /** Bumps on every successful add so the header badge can spring. */
  addedCount: number;
  /** Variant ids with a request in flight. */
  pending: ReadonlySet<string>;
  setCart: (cart: CartView) => void;
  setOpen: (open: boolean) => void;
  markAdded: () => void;
  setPending: (variantId: string, busy: boolean) => void;
}

export const useCartStore = create<CartState>()((set) => ({
  cart: null,
  open: false,
  addedCount: 0,
  pending: new Set(),
  setCart: (cart) => set({ cart }),
  setOpen: (open) => set({ open }),
  markAdded: () => set((state) => ({ addedCount: state.addedCount + 1 })),
  setPending: (variantId, busy) =>
    set((state) => {
      const pending = new Set(state.pending);
      if (busy) pending.add(variantId);
      else pending.delete(variantId);
      return { pending };
    }),
}));

/**
 * The cart with one line's quantity changed, re-totalled locally for the
 * optimistic frame. The discount keeps its last server amount (capped at the
 * new subtotal); the server's answer follows in a moment and replaces it.
 */
export function withQuantity(cart: CartView, variantId: string, quantity: number): CartView {
  const lines = cart.lines
    .map((line) =>
      line.variantId === variantId
        ? { ...line, quantity, lineTotalCents: lineTotal({ ...line, quantity }) }
        : line,
    )
    .filter((line) => line.quantity > 0);
  const discountCents = cart.discount?.amountCents ?? 0;
  const totals = priceCart(
    lines.map((line) => ({
      productId: line.productId,
      collectionIds: [],
      unitPriceCents: line.unitPriceCents,
      quantity: line.quantity,
    })),
    discountCents > 0
      ? {
          type: "FIXED",
          value: discountCents,
          scope: "ALL",
          collectionId: null,
          productId: null,
          minSubtotalCents: 0,
        }
      : null,
    cart.shipping,
  );
  return {
    ...cart,
    lines,
    totals,
    discount: cart.discount ? { ...cart.discount, amountCents: totals.discountCents } : null,
  };
}
