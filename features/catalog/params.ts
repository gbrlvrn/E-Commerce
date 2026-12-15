/**
 * Shop filters live in the URL so a filtered view can be shared, bookmarked
 * and restored with the back button. This module turns search params into a
 * typed query and back. It is lenient on input: an unknown sort or a broken
 * price range is dropped, never an error page.
 *
 * URL shape: /shop/vessels?color=ash,moss&material=stoneware&price=500-2000&stock=1&sort=newest&page=2
 * Prices in the URL are whole pesos; everything inside the app is cents.
 */

export const sorts = ["featured", "newest", "price-asc", "price-desc", "best-selling"] as const;
export type Sort = (typeof sorts)[number];

export const sortLabels: Record<Sort, string> = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price, low to high",
  "price-desc": "Price, high to low",
  "best-selling": "Best selling",
};

/** Products per "page". Pages are cumulative: page 3 shows the first 36. */
export const PAGE_SIZE = 12;
const MAX_PAGE = 50;

export interface ShopQuery {
  colors: string[];
  materials: string[];
  /** Inclusive bounds in cents, or null for open-ended. */
  minPriceCents: number | null;
  maxPriceCents: number | null;
  inStock: boolean;
  sort: Sort;
  page: number;
}

export const defaultShopQuery: ShopQuery = {
  colors: [],
  materials: [],
  minPriceCents: null,
  maxPriceCents: null,
  inStock: false,
  sort: "featured",
  page: 1,
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** "Linen blend" → "linen-blend". Used for color and material values in the URL. */
export function toFacetSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function list(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(",") : (value ?? "");
  const slugs = raw
    .split(",")
    .map(toFacetSlug)
    .filter((slug) => slug.length > 0 && slug.length <= 40);
  return [...new Set(slugs)].sort().slice(0, 20);
}

function pesosToCents(text: string): number | null {
  if (!/^\d{1,7}$/.test(text)) return null;
  return Number(text) * 100;
}

function isSort(value: string | undefined): value is Sort {
  return (sorts as readonly string[]).includes(value ?? "");
}

export function parseShopQuery(params: RawSearchParams): ShopQuery {
  const sort = first(params.sort);
  const page = Number(first(params.page));

  let minPriceCents: number | null = null;
  let maxPriceCents: number | null = null;
  const price = first(params.price);
  if (price) {
    const [low = "", high = ""] = price.split("-");
    minPriceCents = low ? pesosToCents(low) : null;
    maxPriceCents = high ? pesosToCents(high) : null;
    if (minPriceCents !== null && maxPriceCents !== null && minPriceCents > maxPriceCents) {
      [minPriceCents, maxPriceCents] = [maxPriceCents, minPriceCents];
    }
  }

  return {
    colors: list(params.color),
    materials: list(params.material),
    minPriceCents,
    maxPriceCents,
    inStock: first(params.stock) === "1",
    sort: isSort(sort) ? sort : defaultShopQuery.sort,
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

/** The inverse of parseShopQuery. Defaults are left out, so the clean URL is the default view. */
export function shopQueryToSearchParams(query: ShopQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.colors.length > 0) params.set("color", [...query.colors].sort().join(","));
  if (query.materials.length > 0) params.set("material", [...query.materials].sort().join(","));
  if (query.minPriceCents !== null || query.maxPriceCents !== null) {
    const low = query.minPriceCents === null ? "" : String(Math.floor(query.minPriceCents / 100));
    const high = query.maxPriceCents === null ? "" : String(Math.ceil(query.maxPriceCents / 100));
    params.set("price", `${low}-${high}`);
  }
  if (query.inStock) params.set("stock", "1");
  if (query.sort !== defaultShopQuery.sort) params.set("sort", query.sort);
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}

export function shopHref(pathname: string, query: ShopQuery): string {
  const search = shopQueryToSearchParams(query).toString();
  return search ? `${pathname}?${search}` : pathname;
}

/** True when any filter (not sort or page) is set. */
export function hasActiveFilters(query: ShopQuery): boolean {
  return (
    query.colors.length > 0 ||
    query.materials.length > 0 ||
    query.minPriceCents !== null ||
    query.maxPriceCents !== null ||
    query.inStock
  );
}

/** Changing a filter or the sort starts again from the first page. */
export function withFilters(query: ShopQuery, changes: Partial<Omit<ShopQuery, "page">>): ShopQuery {
  return { ...query, ...changes, page: 1 };
}
