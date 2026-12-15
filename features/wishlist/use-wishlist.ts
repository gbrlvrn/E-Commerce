"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import { setWishlisted } from "./actions";
import { toggleId } from "./guest";
import { useWishlistStore, writeGuestWishlist } from "./store";

/**
 * Save or unsave a product. The heart changes at once; for signed-in
 * customers the server confirms, and a refusal rolls it back with a toast.
 */
export function useWishlistToggle() {
  const setIds = useWishlistStore((state) => state.setIds);
  const markSaved = useWishlistStore((state) => state.markSaved);

  return useCallback(
    async (productId: string, name: string, saved: boolean) => {
      const { ids: before, mode } = useWishlistStore.getState();
      const next = toggleId(before, productId, saved);
      setIds(next);
      if (saved) markSaved();

      if (mode !== "account") {
        writeGuestWishlist(next);
        return;
      }
      const result = await setWishlisted({ productId, saved });
      if (!result.ok) {
        // Roll back only this product, keeping any other change made meanwhile.
        setIds(toggleId(useWishlistStore.getState().ids, productId, !saved));
        toast.error(result.error, { description: name });
        return;
      }
      setIds(result.data);
    },
    [markSaved, setIds],
  );
}
