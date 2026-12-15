import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { WishlistView } from "@/features/wishlist/components/wishlist-view";
import { getWishlistIds, wishlistProductsFor } from "@/features/wishlist/queries";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your wishlist", robots: { index: false } };

/** Open to guests too: their list lives in the browser until they sign in. */
export default function WishlistPage() {
  return (
    <div className="container-page flex flex-col gap-8 pt-8 pb-24 lg:pt-12">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl tracking-display">Wishlist</h1>
        <p className="text-ink-muted">
          Pieces you’re keeping an eye on. Small batches sell out, so don’t wait too long.
        </p>
      </header>
      <Suspense fallback={<WishlistSkeleton />}>
        <Wishlist />
      </Suspense>
    </div>
  );
}

async function Wishlist() {
  const user = await getCurrentUser();
  const products = user ? await wishlistProductsFor(await getWishlistIds(user.id)) : null;
  return <WishlistView initial={products} />;
}

function WishlistSkeleton() {
  return (
    <div
      className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4"
      aria-busy="true"
      aria-label="Loading your wishlist"
    >
      {[0, 1, 2, 3].map((key) => (
        <Skeleton key={key} className="aspect-[4/5] w-full" />
      ))}
    </div>
  );
}
