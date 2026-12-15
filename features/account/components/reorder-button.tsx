"use client";

import { RotateCcw } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { useCartStore } from "../../cart/store";
import { reorder } from "../order-actions";

/** "Buy again": puts the order back in the cart and opens the drawer, explaining any differences. */
export function ReorderButton({ orderNumber }: { orderNumber: string }) {
  const [pending, startTransition] = useTransition();
  const setCart = useCartStore((state) => state.setCart);
  const setOpen = useCartStore((state) => state.setOpen);
  const markAdded = useCartStore((state) => state.markAdded);

  const onClick = () =>
    startTransition(async () => {
      const result = await reorder(orderNumber);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setCart(result.data.cart);
      markAdded();
      setOpen(true);
      const { added, notes } = result.data;
      const summary = `Added ${added} ${added === 1 ? "piece" : "pieces"} to your cart.`;
      if (notes.length > 0) toast.warning(summary, { description: notes.join(" ") });
      else toast.success(summary);
    });

  return (
    <Button variant="secondary" loading={pending} onClick={onClick}>
      <RotateCcw aria-hidden="true" size={16} strokeWidth={1.5} />
      Buy again
    </Button>
  );
}
