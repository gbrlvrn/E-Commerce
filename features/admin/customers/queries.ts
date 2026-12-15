import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gt,
  ilike,
  inArray,
  isNull,
  lt,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db/client";
import {
  addresses,
  customerNotes,
  customerTags,
  orders,
  products,
  reviews,
  signInEvents,
  users,
} from "@/db/schema";
import type { OrderStatus, ReviewStatus } from "@/db/schema/enums";

import { SALE_STATUSES } from "../dashboard/queries";
import { requirePermission } from "../guard";
import { getStoreSettings } from "../settings/queries";
import {
  likePattern,
  oneOf,
  param,
  parseTableQuery,
  type SearchParams,
  type TableQuery,
} from "../table/params";
import { NEW_CUSTOMER_DAYS, type Segment, SEGMENTS, segmentsFor, type SegmentRules } from "./segments";

export const CUSTOMER_SORTS = ["ltv", "orders", "lastOrder", "lastSeen", "joined", "name"] as const;
export type CustomerSort = (typeof CUSTOMER_SORTS)[number];

export interface CustomerQuery extends TableQuery<CustomerSort> {
  segment: Segment | undefined;
  tag: string | undefined;
}

export function parseCustomerQuery(params: SearchParams): CustomerQuery {
  const tag = param(params, "tag")?.trim().slice(0, 24);
  return {
    ...parseTableQuery(params, { sorts: CUSTOMER_SORTS, defaultSort: "ltv", defaultDir: "desc" }),
    segment: oneOf(params, "segment", SEGMENTS),
    tag: tag || undefined,
  };
}

/*
 * Orders count toward a customer when placed while signed in, or as a guest
 * with their verified email: the same rule as the customer's own account.
 */
const o = alias(orders, "o");
const isSale = inArray(o.status, [...SALE_STATUSES]);
const ownsOrder = or(
  eq(o.userId, users.id),
  and(isNull(o.userId), eq(users.emailVerified, true), eq(o.email, sql`lower(${users.email})`)),
);

const customerStats = db.$with("customer_stats").as(
  db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      createdAt: users.createdAt,
      lastSeenAt: users.lastSeenAt,
      lifetimeValueCents: sql<number>`coalesce(sum(${o.totalCents}) filter (where ${isSale}), 0)::int`.as(
        "lifetime_value_cents",
      ),
      orderCount: sql<number>`(count(${o.id}) filter (where ${isSale}))::int`.as("order_count"),
      firstOrderAt: sql<string | null>`min(${o.createdAt}) filter (where ${isSale})`.as("first_order_at"),
      lastOrderAt: sql<string | null>`max(${o.createdAt}) filter (where ${isSale})`.as("last_order_at"),
    })
    .from(users)
    .leftJoin(o, ownsOrder)
    .where(and(eq(users.role, "CUSTOMER"), isNull(users.deletedAt)))
    .groupBy(users.id),
);

const outerId = sql.raw(`"customer_stats"."id"`);
const tagsOf = sql<string[]>`array(
  select ct.tag from ${customerTags} ct where ct.customer_id = ${outerId} order by ct.tag
)`;

function segmentCondition(segment: Segment, rules: SegmentRules): SQL {
  switch (segment) {
    case "vip":
      return gt(customerStats.lifetimeValueCents, rules.vipLifetimeValueCents);
    case "at-risk":
      return lt(customerStats.lastOrderAt, sql`now() - make_interval(days => ${rules.atRiskDays})`);
    case "new":
      return sql`${customerStats.createdAt} >= now() - make_interval(days => ${NEW_CUSTOMER_DAYS})`;
  }
}

function customerWhere(query: CustomerQuery, rules: SegmentRules): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.segment) conditions.push(segmentCondition(query.segment, rules));
  if (query.tag) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(customerTags)
          .where(
            and(eq(customerTags.customerId, outerId), sql`lower(${customerTags.tag}) = lower(${query.tag})`),
          ),
      ),
    );
  }
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(ilike(customerStats.name, pattern), ilike(customerStats.email, pattern));
    if (match) conditions.push(match);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

const customerSort = {
  ltv: customerStats.lifetimeValueCents,
  orders: customerStats.orderCount,
  lastOrder: customerStats.lastOrderAt,
  lastSeen: customerStats.lastSeenAt,
  joined: customerStats.createdAt,
  name: customerStats.name,
} as const;

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  lastSeenAt: Date | null;
  lifetimeValueCents: number;
  orderCount: number;
  averageOrderCents: number;
  firstOrderAt: Date | null;
  lastOrderAt: Date | null;
  tags: string[];
  segments: Segment[];
}

const toDate = (value: string | Date | null) => (value === null ? null : new Date(value));

function toRow(
  row: Omit<CustomerRow, "segments" | "averageOrderCents" | "firstOrderAt" | "lastOrderAt"> & {
    firstOrderAt: string | null;
    lastOrderAt: string | null;
  },
  rules: SegmentRules,
  now: Date,
): CustomerRow {
  const lastOrderAt = toDate(row.lastOrderAt);
  return {
    ...row,
    firstOrderAt: toDate(row.firstOrderAt),
    lastOrderAt,
    averageOrderCents: row.orderCount > 0 ? Math.round(row.lifetimeValueCents / row.orderCount) : 0,
    segments: segmentsFor({ ...row, lastOrderAt }, rules, now),
  };
}

function listSelect() {
  return db
    .with(customerStats)
    .select({
      id: customerStats.id,
      name: customerStats.name,
      email: customerStats.email,
      createdAt: customerStats.createdAt,
      lastSeenAt: customerStats.lastSeenAt,
      lifetimeValueCents: customerStats.lifetimeValueCents,
      orderCount: customerStats.orderCount,
      firstOrderAt: customerStats.firstOrderAt,
      lastOrderAt: customerStats.lastOrderAt,
      tags: tagsOf,
    })
    .from(customerStats);
}

function orderFor(query: CustomerQuery) {
  const column = customerSort[query.sort];
  const direction = query.dir === "asc" ? sql`asc nulls last` : sql`desc nulls last`;
  return [sql`${column} ${direction}`, asc(customerStats.name)];
}

export async function listCustomers(
  query: CustomerQuery,
  now: Date,
): Promise<{ rows: CustomerRow[]; total: number; rules: SegmentRules }> {
  await requirePermission("customers:read");
  const rules = await getStoreSettings();
  const where = customerWhere(query, rules);
  const [rows, [counted]] = await Promise.all([
    listSelect()
      .where(where)
      .orderBy(...orderFor(query))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db.with(customerStats).select({ total: count() }).from(customerStats).where(where),
  ]);
  return { rows: rows.map((row) => toRow(row, rules, now)), total: counted?.total ?? 0, rules };
}

export const CUSTOMER_EXPORT_LIMIT = 5000;
export async function exportCustomers(query: CustomerQuery, now: Date): Promise<CustomerRow[]> {
  await requirePermission("customers:read");
  const rules = await getStoreSettings();
  const rows = await listSelect()
    .where(customerWhere(query, rules))
    .orderBy(...orderFor(query))
    .limit(CUSTOMER_EXPORT_LIMIT);
  return rows.map((row) => toRow(row, rules, now));
}

/** Every tag in use, most used first: suggestions for the tag picker and the filter. */
export async function getTagOptions(): Promise<string[]> {
  await requirePermission("customers:read");
  const rows = await db
    .select({ tag: customerTags.tag, uses: count() })
    .from(customerTags)
    .groupBy(customerTags.tag)
    .orderBy(desc(count()), asc(customerTags.tag));
  return rows.map((row) => row.tag);
}

/** Staff and admins who can be @mentioned. */
export async function getMentionableStaff(): Promise<{ id: string; name: string; email: string }[]> {
  await requirePermission("customers:read");
  return db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(and(inArray(users.role, ["STAFF", "ADMIN"]), isNull(users.deletedAt)))
    .orderBy(asc(users.name));
}

// Detail ---------------------------------------------------------------------

export type TimelineEntry =
  | { kind: "order"; at: Date; id: string; number: string; status: OrderStatus; totalCents: number }
  | {
      kind: "review";
      at: Date;
      id: string;
      productName: string;
      productId: string;
      rating: number;
      status: ReviewStatus;
    }
  | { kind: "sign-in"; at: Date; id: string };

export interface CustomerNote {
  id: string;
  body: string;
  createdAt: Date;
  authorId: string | null;
  authorName: string | null;
  mentions: string[];
}

export const TIMELINE_LIMIT = 60;

export async function getCustomer(id: string, now: Date) {
  await requirePermission("customers:read");
  const rules = await getStoreSettings();
  const [row] = await listSelect().where(eq(customerStats.id, id)).limit(1);
  if (!row) return null;
  const customer = toRow(row, rules, now);

  const [profile] = await db
    .select({ phone: users.phone, emailVerified: users.emailVerified })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  const author = alias(users, "author");
  const [orderRows, reviewRows, signIns, notes, addressRows] = await Promise.all([
    db
      .select({ id: o.id, number: o.number, status: o.status, totalCents: o.totalCents, at: o.createdAt })
      .from(o)
      .innerJoin(users, eq(users.id, id))
      .where(ownsOrder)
      .orderBy(desc(o.createdAt))
      .limit(TIMELINE_LIMIT),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        status: reviews.status,
        at: reviews.createdAt,
        productId: products.id,
        productName: products.name,
      })
      .from(reviews)
      .innerJoin(products, eq(products.id, reviews.productId))
      .where(eq(reviews.userId, id))
      .orderBy(desc(reviews.createdAt))
      .limit(TIMELINE_LIMIT),
    db
      .select({ id: signInEvents.id, at: signInEvents.createdAt })
      .from(signInEvents)
      .where(eq(signInEvents.userId, id))
      .orderBy(desc(signInEvents.createdAt))
      .limit(TIMELINE_LIMIT),
    db
      .select({
        id: customerNotes.id,
        body: customerNotes.body,
        createdAt: customerNotes.createdAt,
        authorId: customerNotes.authorId,
        authorName: author.name,
        mentions: customerNotes.mentions,
      })
      .from(customerNotes)
      .leftJoin(author, eq(author.id, customerNotes.authorId))
      .where(eq(customerNotes.customerId, id))
      .orderBy(desc(customerNotes.createdAt)),
    db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, id))
      .orderBy(desc(addresses.isDefault), asc(addresses.createdAt)),
  ]);

  const timeline: TimelineEntry[] = [
    ...orderRows.map((order) => ({ kind: "order" as const, ...order })),
    ...reviewRows.map((review) => ({ kind: "review" as const, ...review })),
    ...signIns.map((signIn) => ({ kind: "sign-in" as const, ...signIn })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, TIMELINE_LIMIT);

  return {
    customer: { ...customer, phone: profile?.phone ?? null, emailVerified: profile?.emailVerified ?? false },
    rules,
    notes: notes satisfies CustomerNote[],
    addresses: addressRows,
    timeline,
  };
}

export type CustomerDetail = NonNullable<Awaited<ReturnType<typeof getCustomer>>>;
