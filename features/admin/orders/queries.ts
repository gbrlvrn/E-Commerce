import "server-only";

import { and, asc, count, desc, eq, ilike, inArray, or, type SQL, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { orderEvents, orderItems, orders, productImages, users } from "@/db/schema";
import { ORDER_STATUSES, type OrderStatus } from "@/components/ui/badge";

import { requirePermission } from "../guard";
import { likePattern, oneOf, parseTableQuery, type SearchParams, type TableQuery } from "../table/params";

export const ORDER_SORTS = ["placed", "total", "number"] as const;
export type OrderSort = (typeof ORDER_SORTS)[number];

/** "open" is everything staff still need to act on: paid, not yet shipped. */
export const ORDER_FILTERS = ["open", ...ORDER_STATUSES] as const;
export type OrderFilter = (typeof ORDER_FILTERS)[number];

export interface OrderListQuery extends TableQuery<OrderSort> {
  status: OrderFilter | undefined;
}

export function parseOrderQuery(params: SearchParams): OrderListQuery {
  return {
    ...parseTableQuery(params, { sorts: ORDER_SORTS, defaultSort: "placed", defaultDir: "desc" }),
    status: oneOf(params, "status", ORDER_FILTERS),
  };
}

const customerName = sql<string>`${orders.shippingAddress}->>'fullName'`;

function where(query: OrderListQuery): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.status === "open") conditions.push(inArray(orders.status, ["PAID", "FULFILLED"]));
  else if (query.status) conditions.push(eq(orders.status, query.status));
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(
      ilike(orders.number, pattern),
      ilike(orders.email, pattern),
      ilike(customerName, pattern),
    );
    if (match) conditions.push(match);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

const sortColumn = { placed: orders.createdAt, total: orders.totalCents, number: orders.number } as const;

export interface OrderRow {
  id: string;
  number: string;
  customerName: string;
  email: string;
  status: OrderStatus;
  items: number;
  totalCents: number;
  placedAt: Date;
}

/**
 * Drizzle leaves columns unqualified in single-table selects, which inside a
 * correlated subquery would bind to the inner table: name the outer column fully.
 */
const outerOrderId = sql.raw(`"orders"."id"`);

const itemCount = sql<number>`(
  select coalesce(sum(oi.quantity), 0)::int from ${orderItems} oi where oi.order_id = ${outerOrderId}
)`;

const rowColumns = {
  id: orders.id,
  number: orders.number,
  customerName,
  email: orders.email,
  status: orders.status,
  items: itemCount,
  totalCents: orders.totalCents,
  placedAt: orders.createdAt,
};

export async function listOrders(query: OrderListQuery): Promise<{ rows: OrderRow[]; total: number }> {
  await requirePermission("orders:read");
  const order = query.dir === "asc" ? asc(sortColumn[query.sort]) : desc(sortColumn[query.sort]);
  const [rows, [counted]] = await Promise.all([
    db
      .select(rowColumns)
      .from(orders)
      .where(where(query))
      .orderBy(order, desc(orders.id))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db.select({ total: count() }).from(orders).where(where(query)),
  ]);
  return { rows, total: counted?.total ?? 0 };
}

/** Every matching order for a CSV export, capped so one request can't pull the whole database. */
export const EXPORT_LIMIT = 5000;
export async function exportOrders(query: OrderListQuery): Promise<OrderRow[]> {
  await requirePermission("orders:read");
  const order = query.dir === "asc" ? asc(sortColumn[query.sort]) : desc(sortColumn[query.sort]);
  return db.select(rowColumns).from(orders).where(where(query)).orderBy(order).limit(EXPORT_LIMIT);
}

export async function getAdminOrder(number: string) {
  await requirePermission("orders:read");
  const [order] = await db
    .select({
      order: orders,
      customer: { id: users.id, name: users.name, email: users.email },
    })
    .from(orders)
    .leftJoin(users, eq(users.id, orders.userId))
    .where(eq(orders.number, number))
    .limit(1);
  if (!order) return null;

  const [items, events] = await Promise.all([
    db
      .select({
        id: orderItems.id,
        productId: orderItems.productId,
        variantId: orderItems.variantId,
        productName: orderItems.productName,
        variantTitle: orderItems.variantTitle,
        sku: orderItems.sku,
        imageUrl: sql<string | null>`coalesce(${orderItems.imageUrl}, (
          select pi.url from ${productImages} pi
          where pi.product_id = "order_items"."product_id"
          order by pi.position limit 1
        ))`,
        unitPriceCents: orderItems.unitPriceCents,
        quantity: orderItems.quantity,
        lineTotalCents: orderItems.lineTotalCents,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.order.id))
      .orderBy(asc(orderItems.productName)),
    db
      .select({
        id: orderEvents.id,
        type: orderEvents.type,
        fromStatus: orderEvents.fromStatus,
        toStatus: orderEvents.toStatus,
        message: orderEvents.message,
        customerVisible: orderEvents.customerVisible,
        createdAt: orderEvents.createdAt,
        actorName: users.name,
      })
      .from(orderEvents)
      .leftJoin(users, eq(users.id, orderEvents.actorId))
      .where(eq(orderEvents.orderId, order.order.id))
      .orderBy(desc(orderEvents.createdAt)),
  ]);

  // Other orders from the same customer, for context.
  const [history] = await db
    .select({ orders: count() })
    .from(orders)
    .where(order.customer ? eq(orders.userId, order.customer.id) : eq(orders.email, order.order.email));

  return { ...order, items, events, customerOrderCount: history?.orders ?? 1 };
}

export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>;
