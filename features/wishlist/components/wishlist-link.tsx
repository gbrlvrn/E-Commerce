"use client";

import { Heart } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";
import { toast } from "sonner";

import { transitions } from "@/lib/motion";

import { mergeGuestWishlist } from "../actions";
import { readGuestWishlist, useWishlistStore, writeGuestWishlist } from "../store";
import { GUEST_WISHLIST_KEY } from "../guest";

/**
 * Loads the wishlist into the store once per page load: the account's list
 * for signed-in customers (folding in anything saved as a guest first), or
 * the browser's list for guests.
 */
function useHydrateWishlist(accountIds: string[] | null) {
  const setIds = useWishlistStore((state) => state.setIds);

  useEffect(() => {
    if (accountIds === null) {
      setIds(readGuestWishlist(), "guest");
      // Keep tabs in step when a guest saves something in another tab.
      const onStorage = (event: StorageEvent) => {
        if (event.key === GUEST_WISHLIST_KEY) setIds(readGuestWishlist());
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    }

    const local = readGuestWishlist();
    setIds(accountIds, "account");
    if (local.length === 0) return;
    let cancelled = false;
    void mergeGuestWishlist(local).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      writeGuestWishlist([]);
      setIds(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [accountIds, setIds]);
}

export function WishlistLink({ accountIds, className }: { accountIds: string[] | null; className: string }) {
  useHydrateWishlist(accountIds);
  const count = useWishlistStore((state) => state.ids.length);
  const savedCount = useWishlistStore((state) => state.savedCount);
  const reduceMotion = useReducedMotion();

  return (
    <Link href="/wishlist" className={className}>
      <Heart aria-hidden="true" size={20} strokeWidth={1.5} />
      <span className="sr-only">
        Wishlist{count > 0 ? `, ${count} ${count === 1 ? "piece" : "pieces"}` : ""}
      </span>
      {count > 0 ? (
        <m.span
          key={savedCount}
          initial={reduceMotion || savedCount === 0 ? false : { scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={transitions.bump}
          aria-hidden="true"
          className="absolute top-1 right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[11px] leading-none font-medium text-surface tabular"
        >
          {count > 99 ? "99+" : count}
        </m.span>
      ) : null}
    </Link>
  );
}
