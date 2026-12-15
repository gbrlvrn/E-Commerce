import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./auth.ts";
import { collections, products, variants } from "./catalog.ts";
import { discountScopeEnum, discountTypeEnum, orderEventTypeEnum, orderStatusEnum } from "./enums.ts";

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp({ withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

/* Carts: the server copy for signed-in customers. Guest carts live in the browser and merge on sign-in. */

export const carts = pgTable("carts", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text()
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  discountCode: text(),
  createdAt,
  updatedAt,
});

export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    cartId: uuid()
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: uuid()
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    quantity: integer().notNull(),
    createdAt,
    updatedAt,
  },
  (t) => [unique().on(t.cartId, t.variantId), check("cart_items_quantity_positive", sql`${t.quantity} > 0`)],
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

/* Discounts */

export const discounts = pgTable(
  "discounts",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Uppercase, 3–20 characters of A–Z, 0–9 and hyphens. */
    code: text().notNull().unique(),
    description: text().notNull(),
    type: discountTypeEnum().notNull(),
    /** PERCENTAGE: whole percent (1–100). FIXED: amount in cents. */
    value: integer().notNull(),
    scope: discountScopeEnum().notNull().default("ALL"),
    collectionId: uuid().references(() => collections.id, { onDelete: "set null" }),
    productId: uuid().references(() => products.id, { onDelete: "set null" }),
    minSubtotalCents: integer().notNull().default(0),
    startsAt: timestamp({ withTimezone: true }),
    endsAt: timestamp({ withTimezone: true }),
    usageLimit: integer(),
    perCustomerLimit: integer(),
    usageCount: integer().notNull().default(0),
    active: boolean().notNull().default(true),
    createdAt,
    updatedAt,
  },
  (t) => [
    check("discounts_value_positive", sql`${t.value} > 0`),
    check("discounts_percentage_max", sql`${t.type} <> 'PERCENTAGE' OR ${t.value} <= 100`),
  ],
);

/* Orders */

/** Order numbers read NC-10001, NC-10002, … */
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 10001 });

/** Address copied onto the order so later edits to the customer's address book don't rewrite history. */
export interface AddressSnapshot {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
}

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    number: text()
      .notNull()
      .unique()
      .default(sql`'NC-' || nextval('order_number_seq')`),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    email: text().notNull(),
    status: orderStatusEnum().notNull().default("PENDING"),
    currency: text().notNull().default("PHP"),
    subtotalCents: integer().notNull(),
    discountCents: integer().notNull().default(0),
    shippingCents: integer().notNull().default(0),
    /** VAT included in the total (prices are VAT-inclusive in the Philippines). */
    taxCents: integer().notNull().default(0),
    totalCents: integer().notNull(),
    discountId: uuid().references(() => discounts.id, { onDelete: "set null" }),
    discountCode: text(),
    stripeSessionId: text().unique(),
    stripePaymentIntentId: text(),
    shippingAddress: jsonb().$type<AddressSnapshot>().notNull(),
    trackingNumber: text(),
    carrier: text(),
    paidAt: timestamp({ withTimezone: true }),
    shippedAt: timestamp({ withTimezone: true }),
    deliveredAt: timestamp({ withTimezone: true }),
    cancelledAt: timestamp({ withTimezone: true }),
    refundedAt: timestamp({ withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (t) => [
    index().on(t.status),
    index().on(t.createdAt),
    index().on(t.userId),
    index().on(t.email),
    check("orders_total_non_negative", sql`${t.totalCents} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid().references(() => products.id, { onDelete: "set null" }),
    variantId: uuid().references(() => variants.id, { onDelete: "set null" }),
    /* Snapshots: what the customer actually bought, at the price they paid. */
    productName: text().notNull(),
    variantTitle: text().notNull(),
    sku: text().notNull(),
    imageUrl: text(),
    unitPriceCents: integer().notNull(),
    quantity: integer().notNull(),
    lineTotalCents: integer().notNull(),
  },
  (t) => [index().on(t.orderId), index().on(t.productId), index().on(t.variantId)],
);

/** Timeline of everything that happened to an order. */
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    type: orderEventTypeEnum().notNull(),
    fromStatus: orderStatusEnum(),
    toStatus: orderStatusEnum(),
    message: text(),
    /** Visible to the customer on their order page. Internal notes are false. */
    customerVisible: boolean().notNull().default(false),
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    metadata: jsonb().$type<Record<string, unknown>>(),
    createdAt,
  },
  (t) => [index().on(t.orderId, t.createdAt)],
);

export const discountRedemptions = pgTable(
  "discount_redemptions",
  {
    id: uuid().primaryKey().defaultRandom(),
    discountId: uuid()
      .notNull()
      .references(() => discounts.id, { onDelete: "cascade" }),
    orderId: uuid()
      .notNull()
      .unique()
      .references(() => orders.id, { onDelete: "cascade" }),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    email: text().notNull(),
    amountCents: integer().notNull(),
    createdAt,
  },
  (t) => [index().on(t.discountId, t.email)],
);
