import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/db/client";
import { analyticsEvents, collections, orderItems, orders, productCollections } from "@/db/schema";
import type { analyticsEventTypeEnum } from "@/db/schema/enums";

import { change, conversionRate, manilaMidnight } from "../dashboard/metrics";
import { SALE_STATUSES } from "../dashboard/queries";
import { requirePermission } from "../guard";
import { type AnalyticsRange, bucketsBetween, type DayRange, type Granularity, shiftDay } from "./range";

type FunnelStep = (typeof analyticsEventTypeEnum.enumValues)[number];

export const FUNNEL_STEPS: { type: FunnelStep; label: string }[] = [
  { type: "VISIT", label: "Visited the store" },
  { type: "PRODUCT_VIEW", label: "Viewed a product" },
  { type: "ADD_TO_CART", label: "Added to cart" },
  { type: "CHECKOUT_STARTED", label: "Started checkout" },
  { type: "ORDER_PLACED", label: "Placed an order" },
];

const sales = sql.join(
  SALE_STATUSES.map((status) => sql`${status}`),
  sql`, `,
);

/** Half-open instants for whole Manila days. */
function bounds(range: DayRange) {
  return { start: manilaMidnight(range.from), end: manilaMidnight(shiftDay(range.to, 1)) };
}

/** date_trunc unit; ISO weeks start on Monday, matching bucketOf(). */
const unit = (granularity: Granularity) => sql.raw(`'${granularity}'`);
const bucketOfOrder = (granularity: Granularity) =>
  sql`to_char(date_trunc(${unit(granularity)}, ${orders.createdAt} at time zone 'Asia/Manila'), 'YYYY-MM-DD')`;

async function totals(range: DayRange) {
  const { start, end } = bounds(range);
  const result = await db.execute<{ revenue: number; orders: number; visits: number }>(sql`
    SELECT
      coalesce((SELECT sum(${orders.totalCents}) FROM ${orders}
        WHERE ${orders.status} IN (${sales}) AND ${orders.createdAt} >= ${start} AND ${orders.createdAt} < ${end}), 0)::int AS revenue,
      (SELECT count(*) FROM ${orders}
        WHERE ${orders.status} IN (${sales}) AND ${orders.createdAt} >= ${start} AND ${orders.createdAt} < ${end})::int AS orders,
      (SELECT count(*) FROM ${analyticsEvents}
        WHERE ${analyticsEvents.type} = 'VISIT' AND ${analyticsEvents.day} BETWEEN ${range.from} AND ${range.to})::int AS visits`);
  const row = result.rows[0] ?? { revenue: 0, orders: 0, visits: 0 };
  return {
    revenueCents: row.revenue,
    orders: row.orders,
    averageOrderCents: row.orders === 0 ? 0 : Math.round(row.revenue / row.orders),
    conversion: conversionRate(row.orders, row.visits),
  };
}

async function revenueByBucket(range: DayRange, granularity: Granularity) {
  const { start, end } = bounds(range);
  const result = await db.execute<{ bucket: string; revenue: number; orders: number }>(sql`
    SELECT ${bucketOfOrder(granularity)} AS bucket, sum(${orders.totalCents})::int AS revenue, count(*)::int AS orders
    FROM ${orders}
    WHERE ${orders.status} IN (${sales}) AND ${orders.createdAt} >= ${start} AND ${orders.createdAt} < ${end}
    GROUP BY 1`);
  return new Map(result.rows.map((row) => [row.bucket, row]));
}

/** Visitor-days that reached each step. */
async function funnel(range: DayRange) {
  const result = await db.execute<{ type: FunnelStep; visitors: number }>(sql`
    SELECT ${analyticsEvents.type} AS type, count(DISTINCT (${analyticsEvents.visitorId}, ${analyticsEvents.day}))::int AS visitors
    FROM ${analyticsEvents}
    WHERE ${analyticsEvents.day} BETWEEN ${range.from} AND ${range.to}
    GROUP BY 1`);
  const counts = new Map(result.rows.map((row) => [row.type, row.visitors]));
  return FUNNEL_STEPS.map((step) => ({ ...step, visitors: counts.get(step.type) ?? 0 }));
}

/** Item sales (before order-level discounts) per collection. A product in two collections counts in both. */
async function salesByCollection(range: DayRange) {
  const { start, end } = bounds(range);
  const result = await db.execute<{
    name: string | null;
    revenue: number;
    units: number;
    orders: number;
  }>(sql`
    SELECT ${collections.name} AS name,
      sum(${orderItems.lineTotalCents})::int AS revenue,
      sum(${orderItems.quantity})::int AS units,
      count(DISTINCT ${orders.id})::int AS orders
    FROM ${orderItems}
    JOIN ${orders} ON ${orders.id} = ${orderItems.orderId}
    LEFT JOIN ${productCollections} ON ${productCollections.productId} = ${orderItems.productId}
    LEFT JOIN ${collections} ON ${collections.id} = ${productCollections.collectionId}
    WHERE ${orders.status} IN (${sales}) AND ${orders.createdAt} >= ${start} AND ${orders.createdAt} < ${end}
    GROUP BY ${collections.name}, ${collections.position}
    ORDER BY revenue DESC`);
  return result.rows.map((row) => ({ ...row, name: row.name ?? "Not in a collection" }));
}

/**
 * Customers are told apart by email, so guest and signed-in orders from the
 * same person count as one customer. An order is "new" when it is that
 * customer's first paid order ever.
 */
async function newVsReturning(range: DayRange, granularity: Granularity) {
  const { start, end } = bounds(range);
  const result = await db.execute<{
    bucket: string;
    new_orders: number;
    returning_orders: number;
    new_revenue: number;
    returning_revenue: number;
    new_customers: number;
    returning_customers: number;
  }>(sql`
    WITH sale AS (
      SELECT ${orders.id} AS id, lower(${orders.email}) AS email, ${orders.totalCents} AS total, ${orders.createdAt} AS created_at
      FROM ${orders} WHERE ${orders.status} IN (${sales})
    ), firsts AS (
      SELECT email, min(created_at) AS first_at FROM sale GROUP BY email
    )
    SELECT
      to_char(date_trunc(${unit(granularity)}, s.created_at at time zone 'Asia/Manila'), 'YYYY-MM-DD') AS bucket,
      (count(*) FILTER (WHERE s.created_at = f.first_at))::int AS new_orders,
      (count(*) FILTER (WHERE s.created_at > f.first_at))::int AS returning_orders,
      coalesce(sum(s.total) FILTER (WHERE s.created_at = f.first_at), 0)::int AS new_revenue,
      coalesce(sum(s.total) FILTER (WHERE s.created_at > f.first_at), 0)::int AS returning_revenue,
      (count(DISTINCT s.email) FILTER (WHERE s.created_at = f.first_at))::int AS new_customers,
      (count(DISTINCT s.email) FILTER (WHERE s.created_at > f.first_at))::int AS returning_customers
    FROM sale s JOIN firsts f USING (email)
    WHERE s.created_at >= ${start} AND s.created_at < ${end}
    GROUP BY ROLLUP (1)`);
  // ROLLUP adds a grand-total row with a null bucket; distinct customers can't be summed from buckets.
  const total = result.rows.find((row) => row.bucket === null);
  return {
    byBucket: new Map(result.rows.filter((row) => row.bucket !== null).map((row) => [row.bucket, row])),
    totals: {
      newOrders: total?.new_orders ?? 0,
      returningOrders: total?.returning_orders ?? 0,
      newRevenueCents: total?.new_revenue ?? 0,
      returningRevenueCents: total?.returning_revenue ?? 0,
      newCustomers: total?.new_customers ?? 0,
      returningCustomers: total?.returning_customers ?? 0,
    },
  };
}

async function trackingStartedOn(): Promise<string | null> {
  const result = await db.execute<{ first: string | null }>(
    sql`SELECT min(${analyticsEvents.day})::text AS first FROM ${analyticsEvents}`,
  );
  return result.rows[0]?.first ?? null;
}

export async function getAnalytics(range: AnalyticsRange) {
  await requirePermission("analytics:read");
  const { granularity } = range;
  const [
    current,
    previous,
    revenue,
    previousRevenue,
    steps,
    previousSteps,
    byCollection,
    customers,
    trackingFrom,
  ] = await Promise.all([
    totals(range),
    totals(range.previous),
    revenueByBucket(range, granularity),
    revenueByBucket(range.previous, granularity),
    funnel(range),
    funnel(range.previous),
    salesByCollection(range),
    newVsReturning(range, granularity),
    trackingStartedOn(),
  ]);

  const buckets = bucketsBetween(range, granularity);
  const previousBuckets = bucketsBetween(range.previous, granularity);
  const series = buckets.map((bucket, index) => {
    const previousBucket = previousBuckets[index];
    return {
      bucket,
      revenue: revenue.get(bucket)?.revenue ?? 0,
      orders: revenue.get(bucket)?.orders ?? 0,
      previous: previousBucket ? (previousRevenue.get(previousBucket)?.revenue ?? 0) : 0,
    };
  });

  return {
    kpis: {
      revenue: { value: current.revenueCents, change: change(current.revenueCents, previous.revenueCents) },
      orders: { value: current.orders, change: change(current.orders, previous.orders) },
      averageOrder: {
        value: current.averageOrderCents,
        change: change(current.averageOrderCents, previous.averageOrderCents),
      },
      conversion: {
        value: current.conversion,
        change:
          current.conversion !== null && previous.conversion !== null
            ? change(current.conversion, previous.conversion)
            : null,
      },
    },
    series,
    funnel: steps.map((step, index) => ({ ...step, previous: previousSteps[index]?.visitors ?? 0 })),
    collections: byCollection,
    customers: {
      ...customers.totals,
      series: buckets.map((bucket) => ({
        bucket,
        newOrders: customers.byBucket.get(bucket)?.new_orders ?? 0,
        returningOrders: customers.byBucket.get(bucket)?.returning_orders ?? 0,
      })),
    },
    /** Funnel numbers before this day don't exist: tracking began then. */
    trackingFrom: trackingFrom !== null && trackingFrom > range.from ? trackingFrom : null,
  };
}

export type AnalyticsData = Awaited<ReturnType<typeof getAnalytics>>;
