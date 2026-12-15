import { describe, expect, it } from "vitest";

import { facetsFor, isNew, listProducts } from "./listing";
import { defaultShopQuery, type ShopQuery } from "./params";
import { product, variant } from "./test-fixtures";

const mug = product({
  slug: "mug",
  featured: true,
  position: 2,
  publishedAt: "2026-03-01T00:00:00.000Z",
  unitsSold90d: 40,
  variants: [
    variant({ options: { Glaze: "Ash" }, priceCents: 120_000, stock: 0 }),
    variant({ options: { Glaze: "Moss" }, priceCents: 120_000, stock: 3 }),
  ],
});
const vase = product({
  slug: "vase",
  position: 1,
  collection: { slug: "vessels", name: "Vessels" },
  publishedAt: "2026-06-01T00:00:00.000Z",
  unitsSold90d: 5,
  variants: [
    variant({ options: { Glaze: "Ash", Size: "Small" }, priceCents: 180_000, stock: 4 }),
    variant({ options: { Glaze: "Ash", Size: "Large" }, priceCents: 320_000, stock: 0 }),
  ],
});
const napkins = product({
  slug: "napkins",
  position: 3,
  material: "Linen blend",
  publishedAt: "2026-05-01T00:00:00.000Z",
  unitsSold90d: 90,
  variants: [variant({ options: { Color: "Oat" }, priceCents: 90_000, stock: 0 })],
});
const catalog = [mug, vase, napkins];

const query = (changes: Partial<ShopQuery>): ShopQuery => ({ ...defaultShopQuery, ...changes });
const slugs = (q: ShopQuery, collectionSlug?: string) =>
  listProducts(catalog, q, { pageSize: 12, collectionSlug }).items.map((item) => item.product.slug);

describe("listProducts", () => {
  it("lists everything in featured order by default", () => {
    expect(slugs(defaultShopQuery)).toEqual(["mug", "vase", "napkins"]);
  });

  it("scopes to a collection", () => {
    expect(slugs(defaultShopQuery, "vessels")).toEqual(["vase"]);
  });

  it("ORs values within a facet and ANDs facets", () => {
    expect(slugs(query({ colors: ["ash", "oat"] })).sort()).toEqual(["mug", "napkins", "vase"]);
    expect(slugs(query({ colors: ["ash", "oat"], materials: ["linen-blend"] }))).toEqual(["napkins"]);
  });

  it("needs one variant to satisfy color, price and stock together", () => {
    // The mug has an in-stock variant (Moss) and an Ash variant, but no in-stock Ash.
    expect(slugs(query({ colors: ["ash"], inStock: true }))).toEqual(["vase"]);
    // The vase has an in-stock variant and one over ₱3,000, but not both at once.
    expect(slugs(query({ minPriceCents: 300_000, inStock: true }))).toEqual([]);
  });

  it("returns the matching variants so the card shows the right price", () => {
    const [item] = listProducts(catalog, query({ minPriceCents: 300_000 }), { pageSize: 12 }).items;
    expect(item?.variants.map((v) => v.priceCents)).toEqual([320_000]);
  });

  it("sorts by price using the cheapest matching variant", () => {
    expect(slugs(query({ sort: "price-asc" }))).toEqual(["napkins", "mug", "vase"]);
    expect(slugs(query({ sort: "price-desc" }))).toEqual(["vase", "mug", "napkins"]);
  });

  it("sorts by newest and best selling", () => {
    expect(slugs(query({ sort: "newest" }))).toEqual(["vase", "napkins", "mug"]);
    expect(slugs(query({ sort: "best-selling" }))).toEqual(["napkins", "mug", "vase"]);
  });

  it("pages cumulatively and says when there is more", () => {
    expect(listProducts(catalog, query({ page: 1 }), { pageSize: 2 })).toMatchObject({
      total: 3,
      hasMore: true,
    });
    const second = listProducts(catalog, query({ page: 2 }), { pageSize: 2 });
    expect(second.items).toHaveLength(3);
    expect(second.hasMore).toBe(false);
  });
});

describe("facetsFor", () => {
  it("counts each product once per value", () => {
    const facets = facetsFor(catalog, defaultShopQuery);
    expect(facets.colors).toEqual([
      { slug: "ash", label: "Ash", count: 2 },
      { slug: "moss", label: "Moss", count: 1 },
      { slug: "oat", label: "Oat", count: 1 },
    ]);
    expect(facets.materials).toEqual([
      { slug: "linen-blend", label: "Linen blend", count: 1 },
      { slug: "stoneware", label: "Stoneware", count: 2 },
    ]);
    expect(facets.price).toEqual({ min: 90_000, max: 320_000 });
    expect(facets.inStockCount).toBe(2);
  });

  it("counts a facet without its own filter, so other values stay selectable", () => {
    const facets = facetsFor(catalog, query({ colors: ["ash"] }));
    expect(facets.colors.find((value) => value.slug === "moss")?.count).toBe(1);
    // Materials do respect the color filter: no Ash linen exists.
    expect(facets.materials.find((value) => value.slug === "linen-blend")?.count).toBe(0);
  });

  it("keeps values ruled out by other filters, at zero, so the list doesn't jump", () => {
    const facets = facetsFor(catalog, query({ inStock: true }));
    expect(facets.colors.map((value) => [value.slug, value.count])).toEqual([
      ["ash", 1],
      ["moss", 1],
      ["oat", 0],
    ]);
  });
});

describe("isNew", () => {
  const now = new Date("2026-12-11T00:00:00.000Z");
  it("is true for 60 days after launch", () => {
    expect(isNew(new Date("2026-10-20T00:00:00.000Z"), now)).toBe(true);
    expect(isNew(new Date("2026-10-01T00:00:00.000Z"), now)).toBe(false);
  });
});
