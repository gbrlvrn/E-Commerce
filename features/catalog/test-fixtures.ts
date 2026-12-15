/** Small hand-made catalog for unit tests. Not imported by app code. */
import type { CatalogProduct, CatalogVariant } from "./types";

let sequence = 0;

export function variant(overrides: Partial<CatalogVariant> = {}): CatalogVariant {
  sequence += 1;
  return {
    id: `v${sequence}`,
    sku: `SKU-${sequence}`,
    title: "Default",
    options: {},
    priceCents: 100_000,
    compareAtCents: null,
    stock: 10,
    lowStockThreshold: 5,
    ...overrides,
  };
}

export function product(overrides: Partial<CatalogProduct> & Pick<CatalogProduct, "slug">): CatalogProduct {
  return {
    id: overrides.slug,
    name: overrides.slug,
    summary: "",
    material: "Stoneware",
    featured: false,
    position: 0,
    publishedAt: "2026-01-01T00:00:00.000Z",
    isNew: false,
    collection: { slug: "tableware", name: "Tableware" },
    images: [],
    variants: [variant()],
    unitsSold90d: 0,
    rating: null,
    ...overrides,
  };
}
