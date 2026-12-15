import type { analyticsEvents, orderItems, orders } from "../schema/index.ts";
import { dayWeight } from "./generate.ts";
import { addDays, createRng, DAY_MS } from "./random.ts";

type EventRow = typeof analyticsEvents.$inferInsert;

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
/** The Manila calendar day of an instant, as YYYY-MM-DD. */
export const manilaDay = (date: Date) =>
  new Date(date.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);

/** Days of history: two 90-day periods, so the longest dashboard range has a comparison. */
export const ANALYTICS_DAYS = 180;
/** Visitors on an average day before seasonality. Tuned so conversion lands around 1.5–2.5%. */
const BASE_VISITORS = 42;

interface AnalyticsInput {
  seed: number;
  now: Date;
  orders: (typeof orders.$inferInsert)[];
  orderItems: (typeof orderItems.$inferInsert)[];
  productIds: string[];
}

/**
 * Anonymous storefront funnel history. Every paid seeded order gets a visitor
 * who went through every step that day; other visitors drop off along the way
 * at rates typical for a small shop. A separate random stream keeps the rest
 * of the seed unchanged.
 */
export function generateAnalytics({ seed, now, orders, orderItems, productIds }: AnalyticsInput): EventRow[] {
  const rng = createRng(seed ^ 0x5eed);
  const events: EventRow[] = [];
  const start = addDays(now, -ANALYTICS_DAYS);
  let counter = 0;
  const visitor = () => {
    counter += 1;
    const hex = counter.toString(16).padStart(12, "0");
    const random = Math.floor(rng.next() * 0xfff)
      .toString(16)
      .padStart(3, "0");
    return `5eed0000-0000-4${random}-8000-${hex}`;
  };

  const itemsByOrder = new Map<string, string[]>();
  for (const item of orderItems) {
    if (!item.orderId || !item.productId) continue;
    itemsByOrder.set(item.orderId, [...(itemsByOrder.get(item.orderId) ?? []), item.productId]);
  }

  // Converting visitors: one per paid order, on the day it was placed.
  for (const order of orders) {
    if (!order.id || !order.createdAt || order.createdAt < start || order.status === "PENDING") continue;
    const day = manilaDay(order.createdAt);
    const id = visitor();
    const bought = [...new Set(itemsByOrder.get(order.id) ?? [])];
    events.push({ visitorId: id, type: "VISIT", day, createdAt: order.createdAt });
    for (const productId of bought) {
      events.push({ visitorId: id, type: "PRODUCT_VIEW", day, productId, createdAt: order.createdAt });
      events.push({ visitorId: id, type: "ADD_TO_CART", day, productId, createdAt: order.createdAt });
    }
    events.push({ visitorId: id, type: "CHECKOUT_STARTED", day, createdAt: order.createdAt });
    events.push({ visitorId: id, type: "ORDER_PLACED", day, orderId: order.id, createdAt: order.createdAt });
  }

  // Everyone else, day by day. Today only counts the part that has happened.
  for (let offset = ANALYTICS_DAYS; offset >= 0; offset -= 1) {
    const at = addDays(now, -offset);
    const day = manilaDay(at);
    const elapsed = offset === 0 ? ((now.getTime() + MANILA_OFFSET_MS) % DAY_MS) / DAY_MS : 1;
    const expected = BASE_VISITORS * dayWeight(at, start, now) * elapsed * (0.85 + rng.next() * 0.3);
    for (let index = 0; index < Math.round(expected); index += 1) {
      const id = visitor();
      events.push({ visitorId: id, type: "VISIT", day, createdAt: at });
      if (!rng.chance(0.62)) continue;
      const viewed = rng.shuffle(productIds).slice(0, rng.int(1, 3));
      for (const productId of viewed)
        events.push({ visitorId: id, type: "PRODUCT_VIEW", day, productId, createdAt: at });
      if (!rng.chance(0.13)) continue;
      events.push({ visitorId: id, type: "ADD_TO_CART", day, productId: rng.pick(viewed), createdAt: at });
      if (rng.chance(0.38)) events.push({ visitorId: id, type: "CHECKOUT_STARTED", day, createdAt: at });
    }
  }
  return events;
}
