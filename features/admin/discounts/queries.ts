import "server-only";

import { and, asc, count, desc, eq, ilike, isNull, ne, or, type SQL, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { collections, discountRedemptions, discounts, orders, products } from "@/db/schema";

import { requirePermission } from "../guard";
import { likePattern, oneOf, parseTableQuery, type SearchParams, type TableQuery } from "../table/params";
import { DISCOUNT_STATUSES, type DiscountStatus, discountStatus } from "./status";

export const DISCOUNT_SORTS = ["created", "code", "uses"] as const;
export type DiscountSort = (typeof DISCOUNT_SORTS)[number];

export interface DiscountQuery extends TableQuery<DiscountSort> {
  status: DiscountStatus | undefined;
}

export function parseDiscountQuery(params: SearchParams): DiscountQuery {
  return {
    ...parseTableQuery(params, { sorts: DISCOUNT_SORTS, defaultSort: "created", defaultDir: "desc" }),
    status: oneOf(params, "status", DISCOUNT_STATUSES),
  };
}

/** The same rules as discountStatus(), in SQL, so the filter pages correctly. */
function statusCondition(status: DiscountStatus): SQL {
  const inactive = sql`not ${discounts.active}`;
  const expired = sql`${discounts.endsAt} is not null and ${discounts.endsAt} <= now()`;
  const usedUp = sql`${discounts.usageLimit} is not null and ${discounts.usageCount} >= ${discounts.usageLimit}`;
  const scheduled = sql`${discounts.startsAt} is not null and ${discounts.startsAt} > now()`;
  switch (status) {
    case "inactive":
      return inactive;
    case "expired":
      return sql`${discounts.active} and (${expired})`;
    case "used-up":
      return sql`${discounts.active} and not coalesce(${expired}, false) and (${usedUp})`;
    case "scheduled":
      return sql`${discounts.active} and not coalesce(${expired}, false) and not coalesce(${usedUp}, false) and (${scheduled})`;
    case "live":
      return sql`${discounts.active} and not coalesce(${expired}, false) and not coalesce(${usedUp}, false) and not coalesce(${scheduled}, false)`;
  }
}

function discountWhere(query: DiscountQuery): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.status) conditions.push(statusCondition(query.status));
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(ilike(discounts.code, pattern), ilike(discounts.description, pattern));
    if (match) conditions.push(match);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

const outerDiscountId = sql.raw(`"discounts"."id"`);
const discountedTotal = sql<number>`(
  select coalesce(sum(dr.amount_cents), 0)::int from ${discountRedemptions} dr where dr.discount_id = ${outerDiscountId}
)`;
const scopeName = sql<string | null>`coalesce(${collections.name}, ${products.name})`;

const discountColumns = {
  id: discounts.id,
  code: discounts.code,
  description: discounts.description,
  type: discounts.type,
  value: discounts.value,
  scope: discounts.scope,
  scopeName,
  minSubtotalCents: discounts.minSubtotalCents,
  startsAt: discounts.startsAt,
  endsAt: discounts.endsAt,
  usageLimit: discounts.usageLimit,
  perCustomerLimit: discounts.perCustomerLimit,
  usageCount: discounts.usageCount,
  active: discounts.active,
  discountedCents: discountedTotal,
  createdAt: discounts.createdAt,
};

export interface DiscountRow {
  id: string;
  code: string;
  description: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  scope: "ALL" | "COLLECTION" | "PRODUCT";
  scopeName: string | null;
  minSubtotalCents: number;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  usageCount: number;
  active: boolean;
  discountedCents: number;
  createdAt: Date;
  status: DiscountStatus;
}

const discountSort = {
  created: discounts.createdAt,
  code: discounts.code,
  uses: discounts.usageCount,
} as const;

function discountSelect() {
  return db
    .select(discountColumns)
    .from(discounts)
    .leftJoin(collections, eq(collections.id, discounts.collectionId))
    .leftJoin(products, eq(products.id, discounts.productId));
}

export async function listDiscounts(
  query: DiscountQuery,
  now: Date,
): Promise<{ rows: DiscountRow[]; total: number }> {
  await requirePermission("discounts:write");
  const order = query.dir === "asc" ? asc(discountSort[query.sort]) : desc(discountSort[query.sort]);
  const [rows, [counted]] = await Promise.all([
    discountSelect()
      .where(discountWhere(query))
      .orderBy(order, asc(discounts.code))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db.select({ total: count() }).from(discounts).where(discountWhere(query)),
  ]);
  return {
    rows: rows.map((row) => ({ ...row, status: discountStatus(row, now) })),
    total: counted?.total ?? 0,
  };
}

export async function exportDiscounts(query: DiscountQuery, now: Date): Promise<DiscountRow[]> {
  await requirePermission("discounts:write");
  const order = query.dir === "asc" ? asc(discountSort[query.sort]) : desc(discountSort[query.sort]);
  const rows = await discountSelect().where(discountWhere(query)).orderBy(order).limit(5000);
  return rows.map((row) => ({ ...row, status: discountStatus(row, now) }));
}

export async function getDiscountForEdit(id: string) {
  await requirePermission("discounts:write");
  const [discount] = await db.select().from(discounts).where(eq(discounts.id, id)).limit(1);
  if (!discount) return null;
  const redemptions = await db
    .select({
      id: discountRedemptions.id,
      orderNumber: orders.number,
      email: discountRedemptions.email,
      amountCents: discountRedemptions.amountCents,
      createdAt: discountRedemptions.createdAt,
    })
    .from(discountRedemptions)
    .innerJoin(orders, eq(orders.id, discountRedemptions.orderId))
    .where(eq(discountRedemptions.discountId, id))
    .orderBy(desc(discountRedemptions.createdAt))
    .limit(50);
  const [totals] = await db
    .select({
      uses: count(),
      discountedCents: sql<number>`coalesce(sum(${discountRedemptions.amountCents}), 0)::int`,
    })
    .from(discountRedemptions)
    .where(eq(discountRedemptions.discountId, id));
  return { discount, redemptions, totals: totals ?? { uses: 0, discountedCents: 0 } };
}

export type DiscountForEdit = NonNullable<Awaited<ReturnType<typeof getDiscountForEdit>>>;

export async function getScopeOptions() {
  await requirePermission("discounts:write");
  const [collectionRows, productRows] = await Promise.all([
    db
      .select({ id: collections.id, name: collections.name })
      .from(collections)
      .orderBy(asc(collections.position)),
    db
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(and(isNull(products.deletedAt), ne(products.status, "ARCHIVED")))
      .orderBy(asc(products.name)),
  ]);
  return { collections: collectionRows, products: productRows };
}

export async function codeInUse(code: string, exceptId?: string): Promise<boolean> {
  const conditions = [eq(discounts.code, code)];
  if (exceptId) conditions.push(ne(discounts.id, exceptId));
  const [row] = await db
    .select({ id: discounts.id })
    .from(discounts)
    .where(and(...conditions))
    .limit(1);
  return row !== undefined;
}
