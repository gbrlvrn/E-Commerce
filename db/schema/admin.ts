import { sql } from "drizzle-orm";
import { date, index, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth.ts";
import { products } from "./catalog.ts";
import { orders } from "./commerce.ts";
import { analyticsEventTypeEnum } from "./enums.ts";

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();

/**
 * First-party, anonymous storefront analytics. A visitor is a random id in a
 * cookie: no names, emails, IP addresses or user agents are stored. Each
 * (visitor, day, step, product) is stored once, so the table stays small and
 * counts are "visitors who did X that day".
 */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    visitorId: text().notNull(),
    type: analyticsEventTypeEnum().notNull(),
    /** Calendar day in the store's time zone (Asia/Manila). */
    day: date({ mode: "string" })
      .notNull()
      .default(sql`(now() at time zone 'Asia/Manila')::date`),
    productId: uuid().references(() => products.id, { onDelete: "set null" }),
    orderId: uuid().references(() => orders.id, { onDelete: "set null" }),
    createdAt,
  },
  (t) => [
    unique("analytics_events_once_per_day").on(t.visitorId, t.day, t.type, t.productId).nullsNotDistinct(),
    index().on(t.type, t.day),
    index().on(t.day),
  ],
);

/** A staff member's saved filters, sort and columns for one admin table. */
export const savedViews = pgTable(
  "saved_views",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Which table, e.g. "orders". */
    tableKey: text().notNull(),
    name: text().notNull(),
    /** The URL query string the view restores: filters, sort, search, page size and hidden columns. */
    query: text().notNull(),
    createdAt,
  },
  (t) => [unique().on(t.userId, t.tableKey, t.name), index().on(t.userId, t.tableKey)],
);
