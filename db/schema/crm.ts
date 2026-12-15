import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./auth.ts";
import { products } from "./catalog.ts";
import { orders } from "./commerce.ts";
import { reviewStatusEnum, roleEnum } from "./enums.ts";

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp({ withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

export const addresses = pgTable(
  "addresses",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text(),
    fullName: text().notNull(),
    phone: text().notNull(),
    line1: text().notNull(),
    line2: text(),
    city: text().notNull(),
    province: text().notNull(),
    postalCode: text().notNull(),
    /** ISO 3166-1 alpha-2. */
    country: text().notNull().default("PH"),
    isDefault: boolean().notNull().default(false),
    createdAt,
    updatedAt,
  },
  (t) => [index().on(t.userId)],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orderId: uuid().references(() => orders.id, { onDelete: "set null" }),
    rating: smallint().notNull(),
    title: text().notNull(),
    body: text().notNull(),
    status: reviewStatusEnum().notNull().default("PENDING"),
    /** True when the reviewer has a delivered order containing the product. */
    verifiedPurchase: boolean().notNull().default(false),
    moderatedAt: timestamp({ withTimezone: true }),
    moderatedById: text().references(() => users.id, { onDelete: "set null" }),
    createdAt,
    updatedAt,
  },
  (t) => [
    unique().on(t.productId, t.userId),
    index().on(t.productId, t.status),
    index().on(t.status, t.createdAt),
    check("reviews_rating_range", sql`${t.rating} BETWEEN 1 AND 5`),
  ],
);

/** Internal CRM notes about a customer. `mentions` holds staff user ids. */
export const customerNotes = pgTable(
  "customer_notes",
  {
    id: uuid().primaryKey().defaultRandom(),
    customerId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    authorId: text().references(() => users.id, { onDelete: "set null" }),
    body: text().notNull(),
    mentions: text()
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    createdAt,
  },
  (t) => [index().on(t.customerId, t.createdAt)],
);

/** Manual tags such as VIP, Wholesale, At risk. Segments (VIP by LTV, New, At risk) are computed, not stored. */
export const customerTags = pgTable(
  "customer_tags",
  {
    customerId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tag: text().notNull(),
    createdById: text().references(() => users.id, { onDelete: "set null" }),
    createdAt,
  },
  (t) => [primaryKey({ columns: [t.customerId, t.tag] }), index().on(t.tag)],
);

/** Every admin mutation: who did what to which record, with before/after values. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid().primaryKey().defaultRandom(),
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    /** Copied so the log stays readable if the staff account is deleted. */
    actorEmail: text().notNull(),
    action: text().notNull(),
    entityType: text().notNull(),
    entityId: text().notNull(),
    before: jsonb().$type<Record<string, unknown>>(),
    after: jsonb().$type<Record<string, unknown>>(),
    ipAddress: text(),
    createdAt,
  },
  (t) => [index().on(t.entityType, t.entityId), index().on(t.createdAt), index().on(t.actorId)],
);

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  source: text().notNull().default("footer"),
  createdAt,
  unsubscribedAt: timestamp({ withTimezone: true }),
});

/** Store-wide settings edited in /admin/settings (one row, id = 1). */
export const storeSettings = pgTable(
  "store_settings",
  {
    id: integer().primaryKey().default(1),
    storeName: text().notNull(),
    supportEmail: text().notNull(),
    currency: text().notNull().default("PHP"),
    freeShippingThresholdCents: integer().notNull(),
    flatShippingCents: integer().notNull(),
    vipLifetimeValueCents: integer().notNull(),
    atRiskDays: integer().notNull().default(90),
    updatedAt,
  },
  (t) => [check("store_settings_singleton", sql`${t.id} = 1`)],
);

/**
 * Sign-ins, for the CRM activity timeline. Sessions can't serve: Better Auth
 * deletes them on sign-out. Only the time is kept: no IP address or device.
 */
export const signInEvents = pgTable(
  "sign_in_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt,
  },
  (t) => [index().on(t.userId, t.createdAt)],
);

/**
 * An admin's invitation to join the team. The link carries a random token;
 * only its SHA-256 hash is stored, so a database leak can't be used to accept.
 */
export const staffInvitations = pgTable(
  "staff_invitations",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Lowercased. */
    email: text().notNull(),
    role: roleEnum().notNull(),
    tokenHash: text().notNull().unique(),
    invitedById: text().references(() => users.id, { onDelete: "set null" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    acceptedAt: timestamp({ withTimezone: true }),
    acceptedById: text().references(() => users.id, { onDelete: "set null" }),
    revokedAt: timestamp({ withTimezone: true }),
    createdAt,
  },
  (t) => [index().on(t.email), check("staff_invitations_staff_role", sql`${t.role} <> 'CUSTOMER'`)],
);
