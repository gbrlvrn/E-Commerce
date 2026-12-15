"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { CartLineItem } from "@/features/cart/components/cart-line-item";
import { CartSummary, FreeShippingProgress } from "@/features/cart/components/cart-summary";
import { useCartStore } from "@/features/cart/store";
import type { CartView } from "@/features/cart/types";
import { useCart, useHydrateCart } from "@/features/cart/use-cart";
import { transitions } from "@/lib/motion";

const triggerClasses =
  "relative inline-flex size-touch press items-center justify-center rounded-md text-ink hover:bg-surface-muted focus-visible:focus-ring";

function CountBadge({ count }: { count: number }) {
  const addedCount = useCartStore((state) => state.addedCount);
  const reduceMotion = useReducedMotion();
  if (count === 0) return null;
  return (
    <m.span
      // Re-keying on each add replays the spring.
      key={addedCount}
      initial={reduceMotion || addedCount === 0 ? false : { scale: 0.6 }}
      animate={{ scale: 1 }}
      transition={transitions.bump}
      aria-hidden="true"
      className="absolute top-1 right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[11px] leading-none font-medium text-surface tabular"
    >
      {count > 99 ? "99+" : count}
    </m.span>
  );
}

/** Shown while the cart is read on the server: a plain link to /cart, no count. */
export function CartButtonFallback() {
  return (
    <Link href="/cart" className={triggerClasses}>
      <ShoppingBag aria-hidden="true" size={20} strokeWidth={1.5} />
      <span className="sr-only">Cart</span>
    </Link>
  );
}

function CartDrawerBody({ cart, close }: { cart: CartView; close: () => void }) {
  if (cart.lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Pieces are made in small batches, so popular glazes sell out. Add what you love while it’s here."
        className="h-full"
      >
        <Button asChild variant="primary">
          <Link href="/shop" onClick={close}>
            Browse the shop <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
          </Link>
        </Button>
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-4 px-6 pt-4">
      <FreeShippingProgress cart={cart} />
      <ul className="flex flex-col divide-y divide-border">
        <AnimatePresence initial={false}>
          {cart.lines.map((line) => (
            <CartLineItem key={line.variantId} line={line} size="sm" onNavigate={close} />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/**
 * Header cart button and drawer. The cart arrives server-priced from the
 * layout; every change goes through a Server Action that returns the new one.
 */
export function CartButton({ initialCart }: { initialCart: CartView }) {
  useHydrateCart(initialCart);
  const cart = useCart(initialCart) ?? initialCart;
  const open = useCartStore((state) => state.open);
  const setOpen = useCartStore((state) => state.setOpen);
  const count = cart.totals.itemCount;
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className={triggerClasses}>
        <ShoppingBag aria-hidden="true" size={20} strokeWidth={1.5} />
        <CountBadge count={count} />
        <span className="sr-only">
          Cart, {count} {count === 1 ? "item" : "items"}
        </span>
      </SheetTrigger>
      <SheetContent
        side="right"
        title={count > 0 ? `Your cart (${count})` : "Your cart"}
        footer={
          cart.lines.length > 0 ? (
            <div className="flex flex-col gap-3">
              <CartSummary cart={cart} onCheckout={close} />
              <Link
                href="/cart"
                onClick={close}
                className="self-center rounded-xs text-sm text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:focus-ring"
              >
                View full cart
              </Link>
            </div>
          ) : undefined
        }
      >
        <CartDrawerBody cart={cart} close={close} />
      </SheetContent>
    </Sheet>
  );
}
