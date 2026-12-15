"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

import { useCartActions } from "../../cart/use-cart";
import { ProductCard } from "../../catalog/components/product-card";
import type { CatalogProduct } from "../../catalog/types";
import { loadWishlistProducts } from "../actions";
import { readGuestWishlist, useWishlistStore } from "../store";
import { useWishlistToggle } from "../use-wishlist";

const gridClasses = "grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4";

/**
 * The saved pieces. Signed-in customers get the list from the server; a
 * guest's list is read from the browser and its products fetched once. Pieces
 * unsaved here disappear straight away.
 */
export function WishlistView({ initial }: { initial: CatalogProduct[] | null }) {
  const [products, setProducts] = useState(initial);
  const ids = useWishlistStore((state) => state.ids);
  const mode = useWishlistStore((state) => state.mode);

  useEffect(() => {
    if (initial !== null) return;
    let cancelled = false;
    void loadWishlistProducts(readGuestWishlist()).then((result) => {
      if (cancelled) return;
      if (!result.ok) toast.error(result.error);
      setProducts(result.ok ? result.data : []);
    });
    return () => {
      cancelled = true;
    };
  }, [initial]);

  // Ids saved after this page rendered (a guest list merged on sign-in, another tab): fetch their cards.
  const missing =
    products === null || mode === "loading" ? [] : ids.filter((id) => !products.some((p) => p.id === id));
  const missingKey = missing.join(",");
  useEffect(() => {
    if (missingKey === "") return;
    let cancelled = false;
    void loadWishlistProducts(missingKey.split(",")).then((result) => {
      if (cancelled || !result.ok) return;
      setProducts((current) => [
        ...(current ?? []),
        ...result.data.filter((p) => !current?.some((c) => c.id === p.id)),
      ]);
    });
    return () => {
      cancelled = true;
    };
  }, [missingKey]);

  // Until the store has loaded, trust the server's list.
  const shown =
    mode === "loading" || products === null
      ? (products ?? [])
      : ids.flatMap((id) => {
          const product = products.find((candidate) => candidate.id === id);
          return product ? [product] : [];
        });

  // Unsaving a piece removes its card, and the focused heart with it. Hand focus
  // to the status line (or the empty state) so keyboard users aren't dropped to the page start.
  const statusRef = useRef<HTMLDivElement>(null);
  const previousCount = useRef(shown.length);
  useEffect(() => {
    const shrank = shown.length < previousCount.current;
    previousCount.current = shown.length;
    if (shrank && (document.activeElement === document.body || document.activeElement === null)) {
      statusRef.current?.focus();
    }
  }, [shown.length]);

  if (products === null) {
    return (
      <ul className={gridClasses} aria-busy="true" aria-label="Loading your wishlist">
        {[0, 1, 2, 3].map((key) => (
          <li key={key} className="flex flex-col gap-3">
            <Skeleton className="aspect-[4/5] w-full" />
            <Skeleton className="h-4 w-2/3" />
          </li>
        ))}
      </ul>
    );
  }

  if (shown.length === 0) {
    return (
      <div ref={statusRef} tabIndex={-1} className="rounded-md focus-visible:focus-ring">
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          description="Tap the heart on any piece to keep it here while you decide."
          className="rounded-md border border-border"
        >
          <Button asChild variant="primary">
            <Link href="/shop">Browse the shop</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p
        ref={statusRef}
        tabIndex={-1}
        className="self-start rounded-xs text-sm text-ink-muted focus-visible:focus-ring"
        aria-live="polite"
      >
        {shown.length} {shown.length === 1 ? "piece" : "pieces"} saved
        {mode === "guest" ? ". Sign in to keep them on every device." : ""}
      </p>
      <ul className={gridClasses}>
        {shown.map((product) => (
          <li key={product.id} className="flex flex-col gap-3">
            <ProductCard product={product} sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" />
            <WishlistItemAction product={product} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Move to cart" when there's one in-stock option; otherwise a link to choose. */
function WishlistItemAction({ product }: { product: CatalogProduct }) {
  const { add } = useCartActions();
  const toggle = useWishlistToggle();
  const [pending, startTransition] = useTransition();
  const inStock = product.variants.filter((variant) => variant.stock > 0);
  const only = product.variants.length === 1 ? inStock[0] : undefined;

  if (inStock.length === 0) {
    return <p className="text-sm text-ink-muted">Sold out for now. We’ll keep it here.</p>;
  }
  if (!only) {
    return (
      <Button asChild variant="secondary" size="sm" className="self-start">
        <Link href={`/products/${product.slug}`}>
          Choose options<span className="sr-only"> for {product.name}</span>
        </Link>
      </Button>
    );
  }
  return (
    <Button
      variant="secondary"
      size="sm"
      className="self-start"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          if (await add(only.id, 1)) await toggle(product.id, product.name, false);
        })
      }
    >
      Move to cart<span className="sr-only">: {product.name}</span>
    </Button>
  );
}
