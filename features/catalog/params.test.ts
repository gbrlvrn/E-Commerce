import { describe, expect, it } from "vitest";

import {
  defaultShopQuery,
  hasActiveFilters,
  parseShopQuery,
  shopHref,
  shopQueryToSearchParams,
  toFacetSlug,
  withFilters,
} from "./params";

describe("toFacetSlug", () => {
  it("lowercases, strips accents and joins words with hyphens", () => {
    expect(toFacetSlug("Linen blend")).toBe("linen-blend");
    expect(toFacetSlug("  Crème  Brûlée ")).toBe("creme-brulee");
    expect(toFacetSlug("Soy wax!")).toBe("soy-wax");
  });
});

describe("parseShopQuery", () => {
  it("returns the defaults for an empty URL", () => {
    expect(parseShopQuery({})).toEqual(defaultShopQuery);
  });

  it("reads every filter", () => {
    expect(
      parseShopQuery({
        color: "moss,Ash",
        material: "stoneware",
        price: "500-2000",
        stock: "1",
        sort: "newest",
        page: "3",
      }),
    ).toEqual({
      colors: ["ash", "moss"],
      materials: ["stoneware"],
      minPriceCents: 50_000,
      maxPriceCents: 200_000,
      inStock: true,
      sort: "newest",
      page: 3,
    });
  });

  it("accepts repeated params and removes duplicates", () => {
    expect(parseShopQuery({ color: ["ash", "moss,ash"] }).colors).toEqual(["ash", "moss"]);
  });

  it("drops what it can't read instead of failing", () => {
    const query = parseShopQuery({ sort: "cheapest", page: "-2", price: "abc-12.5", stock: "yes" });
    expect(query).toEqual(defaultShopQuery);
  });

  it("allows open-ended price ranges and swaps reversed bounds", () => {
    expect(parseShopQuery({ price: "-1500" })).toMatchObject({ minPriceCents: null, maxPriceCents: 150_000 });
    expect(parseShopQuery({ price: "900-" })).toMatchObject({ minPriceCents: 90_000, maxPriceCents: null });
    expect(parseShopQuery({ price: "2000-500" })).toMatchObject({
      minPriceCents: 50_000,
      maxPriceCents: 200_000,
    });
  });

  it("caps the page so a crafted URL can't ask for everything", () => {
    expect(parseShopQuery({ page: "9999" }).page).toBe(50);
  });
});

describe("shopQueryToSearchParams", () => {
  it("leaves defaults out, so the default view has a clean URL", () => {
    expect(shopQueryToSearchParams(defaultShopQuery).toString()).toBe("");
    expect(shopHref("/shop", defaultShopQuery)).toBe("/shop");
  });

  it("round-trips through parseShopQuery", () => {
    const query = {
      ...defaultShopQuery,
      colors: ["moss", "ash"],
      minPriceCents: 50_000,
      inStock: true,
      sort: "price-asc" as const,
      page: 2,
    };
    const href = shopHref("/shop/vessels", query);
    expect(href).toBe("/shop/vessels?color=ash%2Cmoss&price=500-&stock=1&sort=price-asc&page=2");
    const params = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(parseShopQuery(params)).toEqual({ ...query, colors: ["ash", "moss"] });
  });
});

describe("filters", () => {
  it("knows when a filter is active (sort and page don't count)", () => {
    expect(hasActiveFilters({ ...defaultShopQuery, sort: "newest", page: 4 })).toBe(false);
    expect(hasActiveFilters({ ...defaultShopQuery, inStock: true })).toBe(true);
  });

  it("goes back to page 1 when a filter changes", () => {
    expect(withFilters({ ...defaultShopQuery, page: 3 }, { colors: ["ash"] })).toMatchObject({
      colors: ["ash"],
      page: 1,
    });
  });
});
