import { Suspense } from "react";

import { getCartView } from "@/features/cart/server";

import { CartButton, CartButtonFallback } from "./cart-button";

async function CartLoader() {
  return <CartButton initialCart={await getCartView()} />;
}

/**
 * The cart reads cookies, so it renders in its own Suspense boundary and the
 * rest of the header (and every static page under it) stays prerendered.
 */
export function CartSlot() {
  return (
    <Suspense fallback={<CartButtonFallback />}>
      <CartLoader />
    </Suspense>
  );
}
