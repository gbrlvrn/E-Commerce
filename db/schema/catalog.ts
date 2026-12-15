import { sql, type SQL } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./auth.ts";
import { inventoryReasonEnum, productStatusEnum } from "./enums.ts";

const tsvector = customType<{ data: string }>({
  dataType: () => "tsvector",
});

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp({ withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

export const collections = pgTable("collections", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  description: text().notNull(),
  position: integer().notNull().default(0),
  imageUrl: text(),
  imageAlt: text(),
  imageBlurDataUrl: text(),
  createdAt,
  updatedAt,
});

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    /** Short line under the name on cards. */
    summary: text().notNull(),
    description: text().notNull(),
    materials: text().notNull(),
    care: text().notNull(),
    dimensions: text().notNull(),
    /** Primary material, for the shop filter, e.g. "Stoneware" or "Linen". */
    material: text().notNull(),
    status: productStatusEnum().notNull().default("DRAFT"),
    featured: boolean().notNull().default(false),
    seoTitle: text(),
    seoDescription: text(),
    /** Weighted full-text index: name (A), summary and materials (B), description (C). */
    searchVector: tsvector().generatedAlwaysAs(
      (): SQL => sql`
        setweight(to_tsvector('english', coalesce(${products.name}, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(${products.summary}, '') || ' ' || coalesce(${products.materials}, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(${products.description}, '')), 'C')`,
    ),
    publishedAt: timestamp({ withTimezone: true }),
    /** Soft delete: deleted products disappear from the store but stay on past orders. */
    deletedAt: timestamp({ withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (t) => [
    index().on(t.status),
    index().on(t.material),
    index("products_search_idx").using("gin", t.searchVector),
    index("products_name_trgm_idx").using("gin", sql`${t.name} gin_trgm_ops`),
  ],
);

export const productCollections = pgTable(
  "product_collections",
  {
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    collectionId: uuid()
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.productId, t.collectionId] }), index().on(t.collectionId)],
);

/** Option values for a variant, e.g. { "Glaze": "Ash", "Size": "350ml" }. */
export type VariantOptions = Record<string, string>;

export const variants = pgTable(
  "variants",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text().notNull().unique(),
    /** Human-readable option summary, e.g. "Ash / 350ml". */
    title: text().notNull(),
    options: jsonb().$type<VariantOptions>().notNull().default({}),
    priceCents: integer().notNull(),
    compareAtCents: integer(),
    stock: integer().notNull().default(0),
    lowStockThreshold: integer().notNull().default(5),
    position: integer().notNull().default(0),
    deletedAt: timestamp({ withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (t) => [
    index().on(t.productId),
    check("variants_price_positive", sql`${t.priceCents} > 0`),
    check("variants_stock_non_negative", sql`${t.stock} >= 0`),
    check(
      "variants_compare_at_above_price",
      sql`${t.compareAtCents} IS NULL OR ${t.compareAtCents} > ${t.priceCents}`,
    ),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Set when the image belongs to one variant (e.g. a glaze color). */
    variantId: uuid().references(() => variants.id, { onDelete: "set null" }),
    url: text().notNull(),
    alt: text().notNull(),
    width: integer().notNull(),
    height: integer().notNull(),
    blurDataUrl: text(),
    position: integer().notNull().default(0),
    createdAt,
  },
  (t) => [index().on(t.productId, t.position)],
);

/** Ledger of every stock change: who, when, why and by how much. */
export const inventoryAdjustments = pgTable(
  "inventory_adjustments",
  {
    id: uuid().primaryKey().defaultRandom(),
    variantId: uuid()
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    delta: integer().notNull(),
    stockAfter: integer().notNull(),
    reason: inventoryReasonEnum().notNull(),
    note: text(),
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    orderId: uuid(),
    createdAt,
  },
  (t) => [index().on(t.variantId, t.createdAt), index().on(t.orderId)],
);

/** "Email me when it is back" requests for sold-out variants. */
export const stockNotifications = pgTable(
  "stock_notifications",
  {
    id: uuid().primaryKey().defaultRandom(),
    variantId: uuid()
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    email: text().notNull(),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    /** Set when the email is claimed for sending; cleared again if sending fails. */
    notifiedAt: timestamp({ withTimezone: true }),
    /** Send attempts so far. The daily cron stops retrying after a few. */
    attempts: smallint().notNull().default(0),
    createdAt,
  },
  (t) => [
    uniqueIndex().on(t.variantId, t.email),
    index()
      .on(t.variantId)
      .where(sql`${t.notifiedAt} is null`),
  ],
);
