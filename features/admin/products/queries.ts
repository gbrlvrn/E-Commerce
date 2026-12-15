import "server-only";

import { and, asc, count, desc, eq, ilike, isNull, ne, or, type SQL, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { collections, productCollections, productImages, products, variants } from "@/db/schema";
import { PRODUCT_STATUSES, type ProductStatusValue } from "@/lib/validations/product";

import { requirePermission } from "../guard";
import { likePattern, oneOf, parseTableQuery, type SearchParams, type TableQuery } from "../table/params";

export const PRODUCT_SORTS = ["updated", "name", "price", "stock"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export interface ProductListQuery extends TableQuery<ProductSort> {
  status: ProductStatusValue | undefined;
}

export function parseProductQuery(params: SearchParams): ProductListQuery {
  return {
    ...parseTableQuery(params, { sorts: PRODUCT_SORTS, defaultSort: "updated", defaultDir: "desc" }),
    status: oneOf(params, "status", PRODUCT_STATUSES),
  };
}

/** Outer column named in full so correlated subqueries don't bind it to their own table. */
const outerProductId = sql.raw(`"products"."id"`);

const minPrice = sql<number>`(
  select coalesce(min(v.price_cents), 0)::int from ${variants} v
  where v.product_id = ${outerProductId} and v.deleted_at is null
)`;
const maxPrice = sql<number>`(
  select coalesce(max(v.price_cents), 0)::int from ${variants} v
  where v.product_id = ${outerProductId} and v.deleted_at is null
)`;
const totalStock = sql<number>`(
  select coalesce(sum(v.stock), 0)::int from ${variants} v
  where v.product_id = ${outerProductId} and v.deleted_at is null
)`;
const variantCount = sql<number>`(
  select count(*)::int from ${variants} v where v.product_id = ${outerProductId} and v.deleted_at is null
)`;
const lowStockCount = sql<number>`(
  select count(*)::int from ${variants} v
  where v.product_id = ${outerProductId} and v.deleted_at is null and v.stock <= v.low_stock_threshold
)`;
const coverImage = sql<string | null>`(
  select pi.url from ${productImages} pi where pi.product_id = ${outerProductId} order by pi.position limit 1
)`;

function where(query: ProductListQuery): SQL | undefined {
  const conditions: SQL[] = [isNull(products.deletedAt)];
  if (query.status) conditions.push(eq(products.status, query.status));
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(
      ilike(products.name, pattern),
      ilike(products.slug, pattern),
      sql`exists (select 1 from ${variants} v where v.product_id = ${outerProductId} and v.sku ilike ${pattern})`,
    );
    if (match) conditions.push(match);
  }
  return and(...conditions);
}

const sortColumn = {
  updated: products.updatedAt,
  name: products.name,
  price: minPrice,
  stock: totalStock,
} as const;

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  status: ProductStatusValue;
  imageUrl: string | null;
  variants: number;
  minPriceCents: number;
  maxPriceCents: number;
  stock: number;
  lowStock: number;
  updatedAt: Date;
}

const rowColumns = {
  id: products.id,
  name: products.name,
  slug: products.slug,
  status: products.status,
  imageUrl: coverImage,
  variants: variantCount,
  minPriceCents: minPrice,
  maxPriceCents: maxPrice,
  stock: totalStock,
  lowStock: lowStockCount,
  updatedAt: products.updatedAt,
};

function orderBy(query: ProductListQuery) {
  return query.dir === "asc" ? asc(sortColumn[query.sort]) : desc(sortColumn[query.sort]);
}

export async function listProducts(query: ProductListQuery): Promise<{ rows: ProductRow[]; total: number }> {
  await requirePermission("products:read");
  const [rows, [counted]] = await Promise.all([
    db
      .select(rowColumns)
      .from(products)
      .where(where(query))
      .orderBy(orderBy(query), asc(products.id))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db.select({ total: count() }).from(products).where(where(query)),
  ]);
  return { rows, total: counted?.total ?? 0 };
}

export const PRODUCT_EXPORT_LIMIT = 5000;
export async function exportProducts(query: ProductListQuery): Promise<ProductRow[]> {
  await requirePermission("products:read");
  return db
    .select(rowColumns)
    .from(products)
    .where(where(query))
    .orderBy(orderBy(query))
    .limit(PRODUCT_EXPORT_LIMIT);
}

export async function getCollectionOptions(): Promise<{ id: string; name: string }[]> {
  await requirePermission("products:read");
  return db
    .select({ id: collections.id, name: collections.name })
    .from(collections)
    .orderBy(asc(collections.position));
}

/** Everything the edit form needs, or null if the product doesn't exist (or was deleted). */
export async function getProductForEdit(id: string) {
  await requirePermission("products:read");
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), isNull(products.deletedAt)))
    .limit(1);
  if (!product) return null;
  const [productVariants, images, memberships] = await Promise.all([
    db
      .select()
      .from(variants)
      .where(and(eq(variants.productId, id), isNull(variants.deletedAt)))
      .orderBy(asc(variants.position)),
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.position)),
    db
      .select({ collectionId: productCollections.collectionId })
      .from(productCollections)
      .where(eq(productCollections.productId, id)),
  ]);
  return {
    product,
    variants: productVariants,
    images,
    collectionIds: memberships.map((row) => row.collectionId),
  };
}

export type ProductForEdit = NonNullable<Awaited<ReturnType<typeof getProductForEdit>>>;

/** True when another product (deleted ones included: their URLs may still be linked) uses the slug. */
export async function slugInUse(slug: string, exceptId: string | undefined): Promise<boolean> {
  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .where(exceptId ? and(eq(products.slug, slug), ne(products.id, exceptId)) : eq(products.slug, slug))
    .limit(1);
  return row !== undefined;
}
