import "server-only";

import { and, asc, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/db/client";
import {
  collections,
  orderItems,
  orders,
  productCollections,
  productImages,
  products,
  reviews,
  users,
  variants,
} from "@/db/schema";
import type { OrderStatus } from "@/db/schema/enums";

import { catalogTags } from "./cache";
import { isNew } from "./listing";
import type {
  CatalogCollection,
  CatalogImage,
  CatalogProduct,
  CatalogVariant,
  ProductDetail,
  ProductReview,
  ReviewSummary,
  SearchHit,
} from "./types";

/**
 * Public catalog reads. Everything here is visible to any visitor, so there is
 * no authorization check: only PUBLISHED, non-deleted products are returned.
 * Results are cached with `use cache` and tagged (see cache.ts).
 */

/** Orders that count as a sale. */
const soldStatuses: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

const visible = and(eq(products.status, "PUBLISHED"), isNull(products.deletedAt));

function toImage(row: typeof productImages.$inferSelect): CatalogImage {
  return {
    id: row.id,
    url: row.url,
    alt: row.alt,
    width: row.width,
    height: row.height,
    blurDataUrl: row.blurDataUrl,
    variantId: row.variantId,
  };
}

function toVariant(row: typeof variants.$inferSelect): CatalogVariant {
  return {
    id: row.id,
    sku: row.sku,
    title: row.title,
    options: row.options,
    priceCents: row.priceCents,
    compareAtCents: row.compareAtCents,
    stock: row.stock,
    lowStockThreshold: row.lowStockThreshold,
  };
}

async function loadProducts(where = visible) {
  const rows = await db.query.products.findMany({
    where,
    with: {
      variants: { where: isNull(variants.deletedAt), orderBy: asc(variants.position) },
      images: { orderBy: asc(productImages.position) },
      collections: { with: { collection: true }, orderBy: asc(productCollections.position) },
    },
  });

  const ids = rows.map((row) => row.id);
  if (ids.length === 0) return { rows, sales: new Map<string, number>(), ratings: new Map() };

  const since = new Date(Date.now() - 90 * 86_400_000);
  const salesRows = await db
    .select({ productId: orderItems.productId, units: sql<number>`sum(${orderItems.quantity})::int` })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        inArray(orderItems.productId, ids),
        inArray(orders.status, soldStatuses),
        gte(orders.createdAt, since),
      ),
    )
    .groupBy(orderItems.productId);

  const ratingRows = await db
    .select({
      productId: reviews.productId,
      average: sql<number>`avg(${reviews.rating})::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .where(and(inArray(reviews.productId, ids), eq(reviews.status, "APPROVED")))
    .groupBy(reviews.productId);

  return {
    rows,
    sales: new Map(salesRows.map((row) => [row.productId, row.units])),
    ratings: new Map(ratingRows.map((row) => [row.productId, { average: row.average, count: row.count }])),
  };
}

type LoadedProducts = Awaited<ReturnType<typeof loadProducts>>;

function toCatalogProduct(
  row: LoadedProducts["rows"][number],
  loaded: LoadedProducts,
): CatalogProduct | null {
  const link = row.collections[0];
  if (!link || row.variants.length === 0 || !row.publishedAt) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    material: row.material,
    featured: row.featured,
    position: link.position,
    publishedAt: row.publishedAt.toISOString(),
    isNew: isNew(row.publishedAt, new Date()),
    collection: { slug: link.collection.slug, name: link.collection.name },
    images: row.images.map(toImage),
    variants: row.variants.map(toVariant),
    unitsSold90d: loaded.sales.get(row.id) ?? 0,
    rating: loaded.ratings.get(row.id) ?? null,
  };
}

/** Every published product. Feeds the shop grid, facets, rails and sitemap. */
export async function getCatalog(): Promise<CatalogProduct[]> {
  "use cache";
  cacheTag(catalogTags.catalog);
  cacheLife("hours");

  const loaded = await loadProducts();
  return loaded.rows
    .map((row) => toCatalogProduct(row, loaded))
    .filter((product): product is CatalogProduct => product !== null);
}

export async function getCollections(): Promise<CatalogCollection[]> {
  "use cache";
  cacheTag(catalogTags.catalog);
  cacheLife("hours");

  const [rows, catalog] = await Promise.all([
    db.select().from(collections).orderBy(asc(collections.position)),
    getCatalog(),
  ]);
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    image: row.imageUrl
      ? { url: row.imageUrl, alt: row.imageAlt ?? "", blurDataUrl: row.imageBlurDataUrl }
      : null,
    productCount: catalog.filter((product) => product.collection.slug === row.slug).length,
  }));
}

export async function getCollection(slug: string): Promise<CatalogCollection | null> {
  const all = await getCollections();
  return all.find((collection) => collection.slug === slug) ?? null;
}

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheTag(catalogTags.catalog, catalogTags.product(slug));
  cacheLife("hours");

  const loaded = await loadProducts(and(visible, eq(products.slug, slug)));
  const row = loaded.rows[0];
  if (!row) return null;
  const product = toCatalogProduct(row, loaded);
  if (!product) return null;

  const optionNames: string[] = [];
  for (const variant of row.variants) {
    for (const name of Object.keys(variant.options)) {
      if (!optionNames.includes(name)) optionNames.push(name);
    }
  }

  return {
    ...product,
    description: row.description,
    materials: row.materials,
    care: row.care,
    dimensions: row.dimensions,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    optionNames,
  };
}

/** First name and last initial, e.g. "Camille R." Reviews never show full names. */
function reviewerName(name: string): string {
  const [given = "", ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${given} ${last[0]?.toUpperCase()}.` : given;
}

export async function getProductReviews(
  productId: string,
): Promise<{ summary: ReviewSummary | null; reviews: ProductReview[] }> {
  "use cache";
  cacheTag(catalogTags.reviews(productId));
  cacheLife("hours");

  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      verifiedPurchase: reviews.verifiedPurchase,
      createdAt: reviews.createdAt,
      authorName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(and(eq(reviews.productId, productId), eq(reviews.status, "APPROVED")))
    .orderBy(desc(reviews.createdAt));

  if (rows.length === 0) return { summary: null, reviews: [] };

  const distribution: ReviewSummary["distribution"] = [0, 0, 0, 0, 0];
  let total = 0;
  for (const row of rows) {
    const index = Math.min(Math.max(row.rating, 1), 5) - 1;
    distribution[index] = (distribution[index] ?? 0) + 1;
    total += row.rating;
  }

  return {
    summary: { average: total / rows.length, count: rows.length, distribution },
    reviews: rows.map((row) => ({
      id: row.id,
      rating: row.rating,
      title: row.title,
      body: row.body,
      verifiedPurchase: row.verifiedPurchase,
      createdAt: row.createdAt.toISOString(),
      authorName: reviewerName(row.authorName),
    })),
  };
}

/**
 * "Pairs well with": products most often bought in the same order, from paid
 * orders. Topped up from the same collection when there aren't enough.
 */
export async function getPairings(productId: string, limit = 4): Promise<CatalogProduct[]> {
  "use cache";
  cacheTag(catalogTags.catalog);
  cacheLife("hours");

  const together = await db.execute<{ product_id: string; orders: number }>(sql`
    SELECT other.product_id, count(DISTINCT other.order_id)::int AS orders
    FROM ${orderItems} AS mine
    JOIN ${orderItems} AS other
      ON other.order_id = mine.order_id AND other.product_id <> mine.product_id
    JOIN ${orders} ON ${orders.id} = mine.order_id
    WHERE mine.product_id = ${productId}
      AND ${orders.status} IN ${soldStatuses}
    GROUP BY other.product_id
    ORDER BY orders DESC, other.product_id
    LIMIT 12`);

  const catalog = await getCatalog();
  const byId = new Map(catalog.map((product) => [product.id, product]));
  const self = byId.get(productId);

  const picks: CatalogProduct[] = [];
  for (const row of together.rows) {
    const product = byId.get(row.product_id);
    if (product && !picks.includes(product)) picks.push(product);
    if (picks.length === limit) return picks;
  }
  for (const product of catalog) {
    if (picks.length === limit) break;
    if (
      product.id !== productId &&
      product.collection.slug === self?.collection.slug &&
      !picks.includes(product)
    ) {
      picks.push(product);
    }
  }
  return picks;
}

/**
 * Typo-tolerant product search. Full-text search ranks by relevance; trigram
 * similarity on the name catches misspellings ("ribed vase"), and on variant
 * option values finds glazes and colors ("mosss" finds every Moss piece). Not cached: the
 * query space is unbounded. The search endpoint is rate limited instead.
 */
export async function searchProducts(query: string, limit = 8): Promise<SearchHit[]> {
  const term = query.trim().slice(0, 100);
  if (term.length < 2) return [];

  const result = await db.execute<{
    id: string;
    slug: string;
    name: string;
    summary: string;
    collection_name: string;
    price_cents: number;
    image_url: string | null;
    image_alt: string | null;
    image_blur: string | null;
  }>(sql`
    WITH q AS (SELECT websearch_to_tsquery('english', ${term}) AS ts, ${term}::text AS raw)
    SELECT p.id, p.slug, p.name, p.summary,
      c.name AS collection_name,
      (SELECT min(v.price_cents) FROM ${variants} v WHERE v.product_id = p.id AND v.deleted_at IS NULL) AS price_cents,
      img.url AS image_url, img.alt AS image_alt, img.blur_data_url AS image_blur
    FROM ${products} p
    CROSS JOIN q
    JOIN ${productCollections} pc ON pc.product_id = p.id
    JOIN ${collections} c ON c.id = pc.collection_id
    LEFT JOIN LATERAL (
      SELECT url, alt, blur_data_url FROM ${productImages} i
      WHERE i.product_id = p.id ORDER BY i.position LIMIT 1
    ) img ON true
    LEFT JOIN LATERAL (
      SELECT coalesce(string_agg(DISTINCT o.value, ' '), '') AS text
      FROM ${variants} v, jsonb_each_text(v.options) o
      WHERE v.product_id = p.id AND v.deleted_at IS NULL
    ) opt ON true
    WHERE p.status = 'PUBLISHED' AND p.deleted_at IS NULL
      AND (
        p.search_vector @@ q.ts
        OR word_similarity(q.raw, p.name) > 0.4
        OR p.name ILIKE '%' || q.raw || '%'
        OR word_similarity(q.raw, opt.text) > 0.5
      )
    ORDER BY
      ts_rank(p.search_vector, q.ts) * 2 + word_similarity(q.raw, p.name) + word_similarity(q.raw, opt.text) * 0.5 DESC,
      p.name
    LIMIT ${limit}`);

  return result.rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    collectionName: row.collection_name,
    priceCents: row.price_cents,
    image: row.image_url
      ? { url: row.image_url, alt: row.image_alt ?? "", blurDataUrl: row.image_blur }
      : null,
  }));
}
