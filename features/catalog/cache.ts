/**
 * Cache tags for catalog data. Reads tag their results with these; anything
 * that changes the catalog (admin edits in Phase 6, paid orders changing
 * stock and best sellers in Phase 4) revalidates them.
 */
export const catalogTags = {
  /** The whole catalog snapshot: grid, rails, facets, collections, sitemap. */
  catalog: "catalog",
  product: (slug: string) => `product:${slug}`,
  reviews: (productId: string) => `reviews:${productId}`,
} as const;
