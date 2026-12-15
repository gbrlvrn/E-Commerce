import "server-only";

import { and, asc, count, desc, eq, gte, inArray, isNull, lt, lte, sql, sum } from "drizzle-orm";
import { io } from "next/cache";

import { db } from "@/db/client";
import { analyticsEvents, orderItems, orders, productImages, products, variants } from "@/db/schema";
import type { OrderStatus } from "@/components/ui/badge";

import { requirePermission } from "../guard";
import {
  averageOrderValue,
  change,
  conversionRate,
  type DashboardRange,
  fillDays,
  type Period,
  periods,
} from "./metrics";

/** Orders that count as sales: paid and not cancelled or refunded. */
export const SALE_STATUSES = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"] as const satisfies OrderStatus[];

const manilaDate = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Manila', 'YYYY-MM-DD')`;

async function totals(period: Period) {
  const [sales] = await db
    .select({ revenue: sum(orders.totalCents).mapWith(Number), orders: count() })
    .from(orders)
    .where(
      and(
        inArray(orders.status, SALE_STATUSES),
        gte(orders.createdAt, period.start),
        lt(orders.createdAt, period.end),
      ),
    );
  const [visits] = await db
    .select({ visits: count() })
    .from(analyticsEvents)
    .where(
      and(
        eq(analyticsEvents.type, "VISIT"),
        gte(analyticsEvents.day, period.from),
        lte(analyticsEvents.day, period.to),
      ),
    );
  const revenue = sales?.revenue ?? 0;
  const orderCount = sales?.orders ?? 0;
  return {
    revenue,
    orders: orderCount,
    aov: averageOrderValue(revenue, orderCount),
    conversion: conversionRate(orderCount, visits?.visits ?? 0),
  };
}

async function dailyRevenue(period: Period) {
  const rows = await db
    .select({ day: manilaDate, revenue: sum(orders.totalCents).mapWith(Number) })
    .from(orders)
    .where(
      and(
        inArray(orders.status, SALE_STATUSES),
        gte(orders.createdAt, period.start),
        lt(orders.createdAt, period.end),
      ),
    )
    .groupBy(manilaDate);
  return fillDays(period.from, period.to, new Map(rows.map((row) => [row.day, row.revenue])));
}

export interface DashboardData {
  range: DashboardRange;
  kpis: {
    revenue: { value: number; change: number | null };
    orders: { value: number; change: number | null };
    aov: { value: number; change: number | null };
    conversion: { value: number | null; change: number | null };
  };
  /** One point per day; `previous` is the same weekday position in the prior period. */
  series: { day: string; revenue: number; previous: number }[];
  recentOrders: { number: string; email: string; status: OrderStatus; totalCents: number; placedAt: Date }[];
  lowStock: {
    variantId: string;
    productId: string;
    productName: string;
    variantTitle: string;
    sku: string;
    stock: number;
    threshold: number;
  }[];
  topProducts: {
    productId: string;
    name: string;
    imageUrl: string | null;
    units: number;
    revenueCents: number;
  }[];
}

export async function getDashboard(range: DashboardRange): Promise<DashboardData> {
  await requirePermission("orders:read");
  // Every figure is relative to the request time, never a prerendered one.
  await io();
  const now = new Date();
  const { current, previous } = periods(range, now);

  const [currentTotals, previousTotals, currentSeries, previousSeries, recentOrders, lowStock, topProducts] =
    await Promise.all([
      totals(current),
      totals(previous),
      dailyRevenue(current),
      dailyRevenue({ ...previous, end: current.start }),
      db
        .select({
          number: orders.number,
          email: orders.email,
          status: orders.status,
          totalCents: orders.totalCents,
          placedAt: orders.createdAt,
        })
        .from(orders)
        .orderBy(desc(orders.createdAt))
        .limit(6),
      db
        .select({
          variantId: variants.id,
          productId: products.id,
          productName: products.name,
          variantTitle: variants.title,
          sku: variants.sku,
          stock: variants.stock,
          threshold: variants.lowStockThreshold,
        })
        .from(variants)
        .innerJoin(products, eq(products.id, variants.productId))
        .where(
          and(
            lte(variants.stock, variants.lowStockThreshold),
            isNull(variants.deletedAt),
            isNull(products.deletedAt),
            inArray(products.status, ["PUBLISHED", "DRAFT"]),
          ),
        )
        .orderBy(asc(variants.stock), asc(products.name))
        .limit(8),
      db
        .select({
          productId: products.id,
          name: products.name,
          units: sum(orderItems.quantity).mapWith(Number),
          revenueCents: sum(orderItems.lineTotalCents).mapWith(Number),
          imageUrl: sql<string | null>`(
          select ${productImages.url} from ${productImages}
          where ${productImages.productId} = ${products.id}
          order by ${productImages.position} limit 1
        )`,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .innerJoin(products, eq(products.id, orderItems.productId))
        .where(
          and(
            inArray(orders.status, SALE_STATUSES),
            gte(orders.createdAt, current.start),
            lt(orders.createdAt, current.end),
          ),
        )
        .groupBy(products.id, products.name)
        .orderBy(desc(sum(orderItems.lineTotalCents)))
        .limit(5),
    ]);

  return {
    range,
    kpis: {
      revenue: {
        value: currentTotals.revenue,
        change: change(currentTotals.revenue, previousTotals.revenue),
      },
      orders: { value: currentTotals.orders, change: change(currentTotals.orders, previousTotals.orders) },
      aov: { value: currentTotals.aov, change: change(currentTotals.aov, previousTotals.aov) },
      conversion: {
        value: currentTotals.conversion,
        change:
          currentTotals.conversion === null || previousTotals.conversion === null
            ? null
            : change(currentTotals.conversion, previousTotals.conversion),
      },
    },
    series: currentSeries.map((point, index) => ({
      day: point.day,
      revenue: point.value,
      previous: previousSeries[index]?.value ?? 0,
    })),
    recentOrders,
    lowStock,
    topProducts,
  };
}
