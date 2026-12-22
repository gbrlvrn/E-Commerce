import { Search, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/features/catalog/components/product-card";
import { gridClasses } from "@/features/catalog/components/shop/grid";
import { getCatalog, getCollections, searchProducts } from "@/features/catalog/queries";
import type { CatalogProduct } from "@/features/catalog/types";
import { searchQuerySchema } from "@/lib/validations/catalog";

export const metadata: Metadata = {
  title: "Search",
  // Result pages are endless and thin; keep them out of search engines.
  robots: { index: false, follow: true },
};

const cardSizes = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

function SearchForm({ defaultValue }: { defaultValue: string }) {
  return (
    <form action="/search" role="search" className="flex max-w-[560px] gap-2">
      <label htmlFor="search-page-input" className="sr-only">
        Search products
      </label>
      <Input
        id="search-page-input"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Search mugs, vases, linen…"
        autoComplete="off"
        className="flex-1"
      />
      <Button type="submit">
        <Search aria-hidden="true" size={16} strokeWidth={1.5} />
        Search
      </Button>
    </form>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const params = await searchParams;
  const raw = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = searchQuerySchema.parse(raw ?? "");
  const [hits, catalog, collections] = await Promise.all([
    searchProducts(query, 24),
    getCatalog(),
    getCollections(),
  ]);
  const byId = new Map(catalog.map((product) => [product.id, product]));
  const products = hits
    .map((hit) => byId.get(hit.id))
    .filter((product): product is CatalogProduct => product !== undefined);

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-4xl tracking-display">
          {query ? (
            <>
              Results for <span className="text-accent">“{query}”</span>
            </>
          ) : (
            "Search"
          )}
        </h1>
        <SearchForm defaultValue={query} />
        {query ? (
          <p className="text-sm text-ink-muted" role="status">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
        ) : null}
      </div>

      {products.length > 0 ? (
        <ul className={gridClasses}>
          {products.map((product, index) => (
            <li key={product.id}>
              <ProductCard product={product} sizes={cardSizes} priority={index < 4} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={SearchX}
          title={query ? `Nothing matches “${query}”` : "What are you looking for?"}
          description={
            query
              ? "Check the spelling, try a broader word like “bowl”, or browse a collection."
              : "Search by product, glaze or material, or start with a collection."
          }
          className="rounded-md border border-border"
        >
          {collections.map((collection) => (
            <Button key={collection.slug} asChild variant="secondary">
              <Link href={`/shop/${collection.slug}`}>{collection.name}</Link>
            </Button>
          ))}
        </EmptyState>
      )}
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-12" aria-busy="true" aria-label="Loading results">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-16 w-[360px] max-w-full" />
        <Skeleton className="h-touch w-[560px] max-w-full" />
      </div>
      <ul className={gridClasses}>
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex flex-col gap-3">
            <Skeleton className="aspect-[4/5] w-full rounded-xs" />
            <Skeleton className="h-6 w-3/4" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="container-page pt-12 pb-24 md:pt-16">
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
