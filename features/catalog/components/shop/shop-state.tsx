"use client";

import { useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useTransition } from "react";

import { type ShopQuery, shopHref } from "../../params";

interface ShopState {
  query: ShopQuery;
  pathname: string;
  /** True while a filter change is loading; the grid dims instead of jumping. */
  isPending: boolean;
  navigate: (next: ShopQuery) => void;
}

const ShopStateContext = createContext<ShopState | null>(null);

/**
 * Owns the shop's URL state on the client. Filter controls call navigate();
 * the server re-renders the grid for the new URL. Each change is a history
 * entry, so Back undoes the last filter. Scroll position is kept.
 */
export function ShopStateProvider({
  query,
  pathname,
  children,
}: {
  query: ShopQuery;
  pathname: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const navigate = (next: ShopQuery) => {
    startTransition(() => {
      router.push(shopHref(pathname, next), { scroll: false });
    });
  };

  return <ShopStateContext value={{ query, pathname, isPending, navigate }}>{children}</ShopStateContext>;
}

export function useShopState(): ShopState {
  const state = use(ShopStateContext);
  if (!state) throw new Error("useShopState must be used inside <ShopStateProvider>");
  return state;
}
