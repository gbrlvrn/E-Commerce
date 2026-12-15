import "server-only";

import { and, asc, count, desc, eq, ilike, isNull, or, type SQL, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { inventoryAdjustments, orders, productImages, products, users, variants } from "@/db/schema";
import type { InventoryReason } from "@/db/schema/enums";
import type { ProductStatusValue } from "@/lib/validations/product";
import { REASON_LABELS } from "@/lib/validations/inventory";

import { requirePermission } from "../guard";
import { likePattern, oneOf, parseTableQuery, type SearchParams, type TableQuery } from "../table/params";

// Stock levels ---------------------------------------------------------------

export const INVENTORY_SORTS = ["product", "sku", "stock"] as const;
export type InventorySort = (typeof INVENTORY_SORTS)[number];
export const STOCK_FILTERS = ["low", "out"] as const;

export interface InventoryQuery extends TableQuery<InventorySort> {
  stock: (typeof STOCK_FILTERS)[number] | undefined;
}

export function parseInventoryQuery(params: SearchParams): InventoryQuery {
  return {
    ...parseTableQuery(params, { sorts: INVENTORY_SORTS, defaultSort: "stock", defaultDir: "asc" }),
    stock: oneOf(params, "stock", STOCK_FILTERS),
  };
}

/** A variant's own photo if it has one, otherwise the product cover. */
const imageUrl = sql<string | null>`(
  select pi.url from ${productImages} pi
  where pi.product_id = ${variants.productId}
  order by (pi.variant_id = ${variants.id}) desc nulls last, pi.position
  limit 1
)`;

function inventoryWhere(query: InventoryQuery): SQL | undefined {
  const conditions: SQL[] = [isNull(variants.deletedAt), isNull(products.deletedAt)];
  if (query.stock === "low") conditions.push(sql`${variants.stock} <= ${variants.lowStockThreshold}`);
  if (query.stock === "out") conditions.push(eq(variants.stock, 0));
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(
      ilike(products.name, pattern),
      ilike(variants.sku, pattern),
      ilike(variants.title, pattern),
    );
    if (match) conditions.push(match);
  }
  return and(...conditions);
}

const inventorySort = { product: products.name, sku: variants.sku, stock: variants.stock } as const;

export interface InventoryRow {
  id: string;
  productId: string;
  productName: string;
  productStatus: ProductStatusValue;
  title: string;
  sku: string;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string | null;
}

const inventoryColumns = {
  id: variants.id,
  productId: products.id,
  productName: products.name,
  productStatus: products.status,
  title: variants.title,
  sku: variants.sku,
  stock: variants.stock,
  lowStockThreshold: variants.lowStockThreshold,
  imageUrl,
};

function inventoryOrder(query: InventoryQuery) {
  const column = inventorySort[query.sort];
  // Ties (many variants share a stock level) fall back to product, then variant position.
  return [query.dir === "asc" ? asc(column) : desc(column), asc(products.name), asc(variants.position)];
}

export async function listInventory(query: InventoryQuery): Promise<{ rows: InventoryRow[]; total: number }> {
  await requirePermission("products:read");
  const [rows, [counted]] = await Promise.all([
    db
      .select(inventoryColumns)
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(inventoryWhere(query))
      .orderBy(...inventoryOrder(query))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db
      .select({ total: count() })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(inventoryWhere(query)),
  ]);
  return { rows, total: counted?.total ?? 0 };
}

export const INVENTORY_EXPORT_LIMIT = 5000;
export async function exportInventory(query: InventoryQuery): Promise<InventoryRow[]> {
  await requirePermission("products:read");
  return db
    .select(inventoryColumns)
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(inventoryWhere(query))
    .orderBy(...inventoryOrder(query))
    .limit(INVENTORY_EXPORT_LIMIT);
}

// Adjustment ledger ----------------------------------------------------------

export const LEDGER_SORTS = ["date", "change"] as const;
export type LedgerSort = (typeof LEDGER_SORTS)[number];
export const LEDGER_REASONS = Object.keys(REASON_LABELS) as InventoryReason[];

export interface LedgerQuery extends TableQuery<LedgerSort> {
  reason: InventoryReason | undefined;
}

export function parseLedgerQuery(params: SearchParams): LedgerQuery {
  return {
    ...parseTableQuery(params, { sorts: LEDGER_SORTS, defaultSort: "date", defaultDir: "desc" }),
    reason: oneOf(params, "reason", LEDGER_REASONS),
  };
}

function ledgerWhere(query: LedgerQuery): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.reason) conditions.push(eq(inventoryAdjustments.reason, query.reason));
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(ilike(products.name, pattern), ilike(variants.sku, pattern));
    if (match) conditions.push(match);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

export interface LedgerRow {
  id: string;
  createdAt: Date;
  productId: string;
  productName: string;
  title: string;
  sku: string;
  delta: number;
  stockAfter: number;
  reason: InventoryReason;
  note: string | null;
  actorName: string | null;
  orderNumber: string | null;
}

const ledgerColumns = {
  id: inventoryAdjustments.id,
  createdAt: inventoryAdjustments.createdAt,
  productId: products.id,
  productName: products.name,
  title: variants.title,
  sku: variants.sku,
  delta: inventoryAdjustments.delta,
  stockAfter: inventoryAdjustments.stockAfter,
  reason: inventoryAdjustments.reason,
  note: inventoryAdjustments.note,
  actorName: users.name,
  orderNumber: orders.number,
};

const ledgerSort = { date: inventoryAdjustments.createdAt, change: inventoryAdjustments.delta } as const;

function ledgerSelect() {
  return db
    .select(ledgerColumns)
    .from(inventoryAdjustments)
    .innerJoin(variants, eq(variants.id, inventoryAdjustments.variantId))
    .innerJoin(products, eq(products.id, variants.productId))
    .leftJoin(users, eq(users.id, inventoryAdjustments.actorId))
    .leftJoin(orders, eq(orders.id, inventoryAdjustments.orderId));
}

export async function listLedger(query: LedgerQuery): Promise<{ rows: LedgerRow[]; total: number }> {
  await requirePermission("products:read");
  const order = query.dir === "asc" ? asc(ledgerSort[query.sort]) : desc(ledgerSort[query.sort]);
  const [rows, [counted]] = await Promise.all([
    ledgerSelect()
      .where(ledgerWhere(query))
      .orderBy(order, desc(inventoryAdjustments.id))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db
      .select({ total: count() })
      .from(inventoryAdjustments)
      .innerJoin(variants, eq(variants.id, inventoryAdjustments.variantId))
      .innerJoin(products, eq(products.id, variants.productId))
      .where(ledgerWhere(query)),
  ]);
  return { rows, total: counted?.total ?? 0 };
}

export async function exportLedger(query: LedgerQuery): Promise<LedgerRow[]> {
  await requirePermission("products:read");
  const order = query.dir === "asc" ? asc(ledgerSort[query.sort]) : desc(ledgerSort[query.sort]);
  return ledgerSelect().where(ledgerWhere(query)).orderBy(order).limit(INVENTORY_EXPORT_LIMIT);
}
