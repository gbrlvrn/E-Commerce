import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { CartPageView } from "@/features/cart/components/cart-page-view";
import { getCartView } from "@/features/cart/server";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: true },
};

async function CartContents() {
  return <CartPageView initialCart={await getCartView()} />;
}

function CartSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex flex-col gap-6">
        {[0, 1].map((key) => (
          <div key={key} className="flex gap-4">
            <Skeleton className="h-[150px] w-[120px]" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-[320px]" />
    </div>
  );
}

export default function CartPage() {
  return (
    <div className="container-page flex flex-col gap-8 py-12">
      <h1 className="font-display text-3xl">Your cart</h1>
      <Suspense fallback={<CartSkeleton />}>
        <CartContents />
      </Suspense>
    </div>
  );
}
