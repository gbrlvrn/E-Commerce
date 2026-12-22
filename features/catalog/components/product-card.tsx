import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { HeartButton } from "@/features/wishlist/components/heart-button";
import { cn } from "@/lib/utils";

import { colorsOf, priceRange, totalStock } from "../listing";
import { toFacetSlug } from "../params";
import { swatchColor } from "../swatches";
import type { CatalogProduct, CatalogVariant } from "../types";
import { Price } from "./price";
import { ProductImage } from "./product-image";

interface ProductCardProps {
  product: CatalogProduct;
  /** Variants that matched the filters; the card shows their price. Defaults to all. */
  variants?: CatalogVariant[];
  sizes: string;
  priority?: boolean;
  className?: string;
}

export function ProductCard({ product, variants, sizes, priority, className }: ProductCardProps) {
  const shown = variants && variants.length > 0 ? variants : product.variants;
  const range = priceRange(shown);
  const single = shown.length === 1 ? shown[0] : undefined;
  const soldOut = totalStock(product) === 0;
  const colors = colorsOf(product);
  const [cover, second] = product.images;

  return (
    <article
      className={cn(
        "product-card group relative flex h-full flex-col rounded-lg border border-border bg-surface",
        className,
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-lg bg-surface-muted">
        {cover ? (
          <ProductImage
            image={cover}
            alt=""
            sizes={sizes}
            priority={priority}
            className="product-card-photo"
          />
        ) : null}
        {second ? (
          <ProductImage
            image={second}
            alt=""
            sizes={sizes}
            className="product-card-photo opacity-0 transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
          />
        ) : null}
        <div className="absolute top-2 left-2 flex gap-1">
          {soldOut ? (
            <Badge tone="neutral">Sold out</Badge>
          ) : product.isNew ? (
            <Badge tone="accent">New</Badge>
          ) : null}
        </div>
        <span
          aria-hidden="true"
          className="product-card-prompt absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2 rounded-md bg-surface px-3 py-2 text-xs font-medium text-ink"
        >
          View piece
          <ArrowUpRight size={16} />
        </span>
      </div>

      <div className="flex flex-col gap-1 p-3 sm:p-4">
        <h3 className="text-base font-medium break-words text-ink">
          {/* The whole card is clickable through this link's ::after. */}
          <Link
            href={`/products/${product.slug}`}
            className="rounded-lg after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:focus-ring"
          >
            {product.name}
          </Link>
        </h3>
        <Price
          cents={range.min}
          maxCents={range.max}
          compareAtCents={single?.compareAtCents}
          className="text-sm text-ink"
        />
        {colors.length > 1 ? (
          <p className="mt-1 flex items-center gap-1">
            {colors.map((color) => (
              <span
                key={color}
                aria-hidden="true"
                className="size-3 rounded-full border border-border-strong"
                style={{ backgroundColor: swatchColor(toFacetSlug(color)) }}
              />
            ))}
            <span className="sr-only">Available in {colors.join(", ")}</span>
          </p>
        ) : null}
      </div>

      {/* Last in the DOM so focus reaches the product name first; positioned over the
          image's top corner and above the card link's full-size ::after. */}
      <HeartButton
        productId={product.id}
        productName={product.name}
        className="absolute top-1 right-1 z-10 bg-surface/90 hover:bg-surface"
      />
    </article>
  );
}
