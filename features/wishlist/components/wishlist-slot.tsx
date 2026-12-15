import { Heart } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { getCurrentUser } from "@/lib/auth/session";

import { getWishlistIds } from "../queries";
import { WishlistLink } from "./wishlist-link";

async function WishlistLoader({ className }: { className: string }) {
  const user = await getCurrentUser();
  return <WishlistLink accountIds={user ? await getWishlistIds(user.id) : null} className={className} />;
}

/** The header's wishlist link. Reads the session, so it streams in its own boundary like the cart. */
export function WishlistSlot({ className }: { className: string }) {
  return (
    <Suspense
      fallback={
        <Link href="/wishlist" className={className}>
          <Heart aria-hidden="true" size={20} strokeWidth={1.5} />
          <span className="sr-only">Wishlist</span>
        </Link>
      }
    >
      <WishlistLoader className={className} />
    </Suspense>
  );
}
