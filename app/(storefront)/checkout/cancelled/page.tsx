import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Checkout cancelled",
  robots: { index: false, follow: false },
};

export default function CheckoutCancelledPage() {
  return (
    <div className="container-page py-12">
      <EmptyState
        icon={ShoppingBag}
        as="h1"
        title="Checkout cancelled"
        description="You haven’t been charged. Your cart is just as you left it, whenever you’re ready."
      >
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="primary">
            <Link href="/cart">Back to cart</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/shop">Keep browsing</Link>
          </Button>
        </div>
      </EmptyState>
    </div>
  );
}
