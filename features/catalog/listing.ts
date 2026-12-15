/**
 * Filtering, sorting and facet counts for the shop grid. Pure functions over
 * the cached catalog snapshot (see queries.ts), so they run anywhere and are
 * unit tested without a database.
 *
 * Why in memory: the store has a few dozen products, and one cached snapshot
 * serves every combination of filters without a query per visit. Past a few
 * thousand products this moves into SQL with the same semantics.
 *
 * Semantics:
 * - A product matches when ONE of its variants satisfies the color, price and
 *   stock filters together. "Moss, in stock, under ₱1,500" means a Moss variant
 *   that is in stock and costs under ₱1,500, not three separate variants.
 * - Values within a facet are OR, facets are AND.
 * - Facet counts are disjunctive: each facet is counted with every other
 *   filter applied but not its own, so picking "Ash" doesn't zero out "Moss".
 */
import { type ShopQuery, toFacetSlug } from "./params";
import type { CatalogProduct, CatalogVariant } from "./types";

/** Option names that hold a color for the color filter. */
const colorOptionNames = ["Glaze", "Color"];

export function variantColor(variant: Pick<CatalogVariant, "options">): string | null {
  for (const name of colorOptionNames) {
    const value = variant.options[name];
    if (value) return value;
  }
  return null;
}

export function colorsOf(product: CatalogProduct): string[] {
  const colors = product.variants.map(variantColor).filter((color): color is string => color !== null);
  return [...new Set(colors)];
}

export function priceRange(variants: Pick<CatalogVariant, "priceCents">[]): { min: number; max: number } {
  const prices = variants.map((variant) => variant.priceCents);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function totalStock(product: CatalogProduct): number {
  return product.variants.reduce((sum, variant) => sum + variant.stock, 0);
}

const NEW_FOR_DAYS = 60;
export function isNew(publishedAt: Date, now: Date): boolean {
  return now.getTime() - publishedAt.getTime() < NEW_FOR_DAYS * 86_400_000;
}

type Facet = "colors" | "materials" | "price" | "inStock";

function variantMatches(variant: CatalogVariant, query: ShopQuery, skip?: Facet): boolean {
  if (skip !== "colors" && query.colors.length > 0) {
    const color = variantColor(variant);
    if (!color || !query.colors.includes(toFacetSlug(color))) return false;
  }
  if (skip !== "price") {
    if (query.minPriceCents !== null && variant.priceCents < query.minPriceCents) return false;
    if (query.maxPriceCents !== null && variant.priceCents > query.maxPriceCents) return false;
  }
  if (skip !== "inStock" && query.inStock && variant.stock <= 0) return false;
  return true;
}

function matchingVariants(product: CatalogProduct, query: ShopQuery, skip?: Facet): CatalogVariant[] {
  if (skip !== "materials" && query.materials.length > 0) {
    if (!query.materials.includes(toFacetSlug(product.material))) return [];
  }
  return product.variants.filter((variant) => variantMatches(variant, query, skip));
}

function inCollection(products: CatalogProduct[], collectionSlug?: string): CatalogProduct[] {
  return collectionSlug ? products.filter((product) => product.collection.slug === collectionSlug) : products;
}

export interface ListedProduct {
  product: CatalogProduct;
  /** Variants that satisfy the filters, so the card can show the right price. */
  variants: CatalogVariant[];
}

function compare(sort: ShopQuery["sort"]) {
  const byName = (a: ListedProduct, b: ListedProduct) => a.product.name.localeCompare(b.product.name);
  const minPrice = (item: ListedProduct) => priceRange(item.variants).min;
  switch (sort) {
    case "newest":
      return (a: ListedProduct, b: ListedProduct) =>
        new Date(b.product.publishedAt).getTime() - new Date(a.product.publishedAt).getTime() || byName(a, b);
    case "price-asc":
      return (a: ListedProduct, b: ListedProduct) => minPrice(a) - minPrice(b) || byName(a, b);
    case "price-desc":
      return (a: ListedProduct, b: ListedProduct) => minPrice(b) - minPrice(a) || byName(a, b);
    case "best-selling":
      return (a: ListedProduct, b: ListedProduct) =>
        b.product.unitsSold90d - a.product.unitsSold90d || byName(a, b);
    case "featured":
      return (a: ListedProduct, b: ListedProduct) =>
        Number(b.product.featured) - Number(a.product.featured) || a.product.position - b.product.position;
  }
}

export interface ListingResult {
  items: ListedProduct[];
  /** Products matching the filters, before paging. */
  total: number;
  hasMore: boolean;
}

export function listProducts(
  products: CatalogProduct[],
  query: ShopQuery,
  options: { collectionSlug?: string; pageSize: number },
): ListingResult {
  const matched: ListedProduct[] = [];
  for (const product of inCollection(products, options.collectionSlug)) {
    const variants = matchingVariants(product, query);
    if (variants.length > 0) matched.push({ product, variants });
  }
  matched.sort(compare(query.sort));
  const shown = query.page * options.pageSize;
  return { items: matched.slice(0, shown), total: matched.length, hasMore: matched.length > shown };
}

export interface FacetValue {
  slug: string;
  label: string;
  count: number;
}

export interface Facets {
  colors: FacetValue[];
  materials: FacetValue[];
  /** Bounds of every price in scope, in cents, for the slider. */
  price: { min: number; max: number };
  inStockCount: number;
}

function countValues(entries: string[][]): FacetValue[] {
  const counts = new Map<string, FacetValue>();
  for (const values of entries) {
    for (const label of new Set(values)) {
      const slug = toFacetSlug(label);
      const current = counts.get(slug);
      counts.set(slug, { slug, label, count: (current?.count ?? 0) + 1 });
    }
  }
  return [...counts.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * Every value that exists in scope is returned, with a zero count when the
 * other filters rule it out, so the filter list doesn't jump around.
 */
export function facetsFor(
  products: CatalogProduct[],
  query: ShopQuery,
  options: { collectionSlug?: string } = {},
): Facets {
  const scope = inCollection(products, options.collectionSlug);

  const allColors = countValues(scope.map(colorsOf)).map((value) => ({ ...value, count: 0 }));
  const colorCounts = countValues(
    scope.map((product) =>
      matchingVariants(product, query, "colors")
        .map(variantColor)
        .filter((color): color is string => color !== null),
    ),
  );

  const allMaterials = countValues(scope.map((product) => [product.material])).map((value) => ({
    ...value,
    count: 0,
  }));
  const materialCounts = countValues(
    scope
      .filter((product) => matchingVariants(product, query, "materials").length > 0)
      .map((product) => [product.material]),
  );

  const merge = (all: FacetValue[], counted: FacetValue[]) =>
    all.map((value) => counted.find((entry) => entry.slug === value.slug) ?? value);

  const allVariants = scope.flatMap((product) => product.variants);
  const price = allVariants.length > 0 ? priceRange(allVariants) : { min: 0, max: 0 };

  const inStockCount = scope.filter(
    (product) => matchingVariants(product, { ...query, inStock: true }).length > 0,
  ).length;

  return {
    colors: merge(allColors, colorCounts),
    materials: merge(allMaterials, materialCounts),
    price,
    inStockCount,
  };
}
