"use client";

import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import type { Result } from "@/lib/result";

import { addToCart, applyDiscount, mergeGuestCart, removeDiscount, updateCartLine } from "./actions";
import { useCartStore, withQuantity } from "./store";
import type { CartView } from "./types";

/**
 * Seeds the store with the server-rendered cart and folds a leftover guest
 * cart in once after sign-in. Rendered once, by the header cart button.
 */
export function useHydrateCart(initialCart: CartView) {
  const setCart = useCartStore((state) => state.setCart);
  const merging = useRef(false);

  useEffect(() => {
    setCart(initialCart);
  }, [initialCart, setCart]);

  useEffect(() => {
    if (!initialCart.guestCartPending || merging.current) return;
    merging.current = true;
    void mergeGuestCart().then((result) => {
      if (result.ok) setCart(result.data);
    });
  }, [initialCart.guestCartPending, setCart]);
}

/** The cart to show: the store once hydrated, the server render before that. */
export function useCart(initialCart?: CartView): CartView | null {
  return useCartStore((state) => state.cart) ?? initialCart ?? null;
}

function announceNotices(cart: CartView) {
  for (const notice of cart.notices) toast.warning(notice.message);
}

export function useCartActions() {
  const setCart = useCartStore((state) => state.setCart);
  const setPending = useCartStore((state) => state.setPending);
  const markAdded = useCartStore((state) => state.markAdded);
  const setOpen = useCartStore((state) => state.setOpen);

  const apply = useCallback(
    (result: Result<CartView>, rollback?: CartView | null): result is { ok: true; data: CartView } => {
      if (result.ok) {
        setCart(result.data);
        announceNotices(result.data);
        return true;
      }
      if (rollback) setCart(rollback);
      toast.error(result.error);
      return false;
    },
    [setCart],
  );

  const add = useCallback(
    async (variantId: string, quantity: number): Promise<boolean> => {
      setPending(variantId, true);
      try {
        const ok = apply(await addToCart({ variantId, quantity }));
        if (ok) {
          markAdded();
          setOpen(true);
        }
        return ok;
      } finally {
        setPending(variantId, false);
      }
    },
    [apply, markAdded, setOpen, setPending],
  );

  const setQuantity = useCallback(
    async (variantId: string, quantity: number) => {
      const before = useCartStore.getState().cart;
      if (before) setCart(withQuantity(before, variantId, quantity));
      setPending(variantId, true);
      try {
        apply(await updateCartLine({ variantId, quantity }), before);
      } finally {
        setPending(variantId, false);
      }
    },
    [apply, setCart, setPending],
  );

  const applyCode = useCallback(
    async (code: string) => {
      const result = await applyDiscount({ code });
      if (result.ok) setCart(result.data);
      return result;
    },
    [setCart],
  );

  const removeCode = useCallback(async () => {
    apply(await removeDiscount());
  }, [apply]);

  return {
    add,
    setQuantity,
    remove: (variantId: string) => setQuantity(variantId, 0),
    applyCode,
    removeCode,
  };
}
