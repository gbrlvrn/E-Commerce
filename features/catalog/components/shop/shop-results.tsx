import { SearchX } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

import { facetsFor, listProducts } from "../../listing";
import { PAGE_SIZE, parseShopQuery, type RawSearchParams } from "../../params";
import { getCatalog } from "../../queries";
import { ProductCard } from "../product-card";
import { FilterPanel } from "./filter-panel";
import { gridClasses } from "./grid";
import { LoadMore, ProductGrid } from "./product-grid";
import { ShopStateProvider } from "./shop-state";
import { ShopToolbar } from "./shop-toolbar";

const cardSizes = "(min-width: 1440px) 340px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

const layoutClasses = "grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-12 lg:gap-12";

interface ShopResultsProps {
  searchParams: Promise<RawSearchParams>;
  pathname: string;
  collectionSlug?: string;
}

/** Filters, toolbar and grid. Reads the URL, so it renders per request inside a Suspense boundary. */
export async function ShopResults({ searchParams, pathname, collectionSlug }: ShopResultsProps) {
  const query = parseShopQuery(await searchParams);
  const catalog = await getCatalog();
  const listing = listProducts(catalog, query, { collectionSlug, pageSize: PAGE_SIZE });
  const facets = facetsFor(catalog, query, { collectionSlug });

  return (
    <ShopStateProvider query={query} pathname={pathname}>
      <div className={layoutClasses}>
        <aside aria-label="Filters" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-header pt-6">
            <FilterPanel facets={facets} />
          </div>
        </aside>
        <div className="flex flex-col gap-8 lg:col-span-9">
          <ShopToolbar facets={facets} total={listing.total} />
          {listing.items.length > 0 ? (
            <>
              <h2 className="sr-only">Products</h2>
              <ProductGrid
                items={listing.items.map(({ product, variants }, index) => ({
                  id: product.id,
                  card: (
                    <ProductCard
                      product={product}
                      variants={variants}
                      sizes={cardSizes}
                      priority={index < 3}
                    />
                  ),
                }))}
              />
              <LoadMore shown={listing.items.length} total={listing.total} />
            </>
          ) : (
            <EmptyState
              icon={SearchX}
              title="Nothing matches these filters"
              description="Try removing a filter or widening the price range."
              className="rounded-md border border-border"
            >
              <Button asChild variant="secondary">
                <Link href={pathname} scroll={false}>
                  Clear all filters
                </Link>
              </Button>
            </EmptyState>
          )}
        </div>
      </div>
    </ShopStateProvider>
  );
}

/** Same layout as ShopResults, so nothing shifts when results arrive. */
export function ShopResultsSkeleton() {
  return (
    <div className={layoutClasses} aria-busy="true" aria-label="Loading products">
      <div className="hidden flex-col gap-6 lg:col-span-3 lg:flex">
        {[0, 1, 2].map((group) => (
          <div key={group} className="flex flex-col gap-3 border-t border-border pt-4">
            <Skeleton className="h-6 w-[96px]" />
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-6 w-full" />
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-8 lg:col-span-9">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-[120px]" />
          <Skeleton className="h-touch w-[208px]" />
        </div>
        <ul className={gridClasses}>
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} className="flex flex-col gap-3">
              <Skeleton className="aspect-[4/5] w-full rounded-xs" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-6 w-1/3" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
