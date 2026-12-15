"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import { AnimatePresence } from "motion/react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

import type { CartView } from "../types";
import { useCart } from "../use-cart";
import { CartLineItem } from "./cart-line-item";
import { CartSummary, FreeShippingProgress } from "./cart-summary";

/** The full cart page. Shares the store with the drawer, so both always agree. */
export function CartPageView({ initialCart }: { initialCart: CartView }) {
  const cart = useCart(initialCart) ?? initialCart;

  if (cart.lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Pieces are made in small batches, so popular glazes sell out. Add what you love while it’s here."
      >
        <Button asChild variant="primary">
          <Link href="/shop">
            Browse the shop <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
          </Link>
        </Button>
      </EmptyState>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-labelledby="cart-items-heading" className="flex flex-col gap-4">
        <h2 id="cart-items-heading" className="sr-only">
          Items
        </h2>
        <FreeShippingProgress cart={cart} />
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          <AnimatePresence initial={false}>
            {cart.lines.map((line) => (
              <CartLineItem key={line.variantId} line={line} />
            ))}
          </AnimatePresence>
        </ul>
        <Link
          href="/shop"
          className="self-start rounded-xs text-sm text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:focus-ring"
        >
          Continue shopping
        </Link>
      </section>
      <section
        aria-labelledby="cart-summary-heading"
        className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6 lg:sticky lg:top-[calc(var(--header-height)+24px)]"
      >
        <h2 id="cart-summary-heading" className="text-md font-medium">
          Order summary
        </h2>
        <CartSummary cart={cart} />
      </section>
    </div>
  );
}
