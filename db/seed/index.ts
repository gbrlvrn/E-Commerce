/**
 * Resets the database to the demo store: empties every table, then writes the
 * catalog, customers, a year of orders and the three demo accounts.
 *
 *   pnpm db:seed
 *
 * Safe to run repeatedly. The Phase 8 nightly reset uses the same script.
 * Refuses to run against a production database unless --yes is passed.
 */

import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

import { db, pool } from "../client.ts";
import * as schema from "../schema/index.ts";
import { DEMO_PASSWORD, demoAccounts } from "../../lib/auth/demo.ts";
import { generateSeed } from "./generate.ts";
import { ANALYTICS_DAYS, generateAnalytics } from "./analytics.ts";

const SEED = 20_240_517;
const BATCH_SIZE = 500;

async function insertInBatches<T extends PgTable>(table: T, rows: T["$inferInsert"][]) {
  for (let index = 0; index < rows.length; index += BATCH_SIZE) {
    await db.insert(table).values(rows.slice(index, index + BATCH_SIZE));
  }
}

async function main() {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--yes")) {
    throw new Error("Refusing to reseed with NODE_ENV=production. Pass --yes if this is the demo database.");
  }

  const started = performance.now();
  const seededAt = new Date();
  const data = generateSeed({ seed: SEED, now: seededAt });
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      TRUNCATE TABLE
        audit_logs, newsletter_subscribers, customer_tags, customer_notes, reviews,
        discount_redemptions, order_events, order_items, orders, discounts,
        wishlist_items, cart_items, carts, addresses, inventory_adjustments,
        stock_notifications, product_images, variants, product_collections, products, collections,
        analytics_events, saved_views, sign_in_events, staff_invitations,
        verifications, accounts, sessions, users, store_settings
      RESTART IDENTITY CASCADE`);
    await tx.execute(sql`ALTER SEQUENCE order_number_seq RESTART WITH 10001`);
  });

  // Order matters: each table after the ones it references.
  await insertInBatches(schema.users, data.users);
  await insertInBatches(
    schema.accounts,
    Object.values(demoAccounts).map((account) => {
      const user = data.users.find((candidate) => candidate.email === account.email);
      if (!user?.id) throw new Error(`Demo user ${account.email} missing from the seed`);
      return {
        id: crypto.randomUUID(),
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password: passwordHash,
      };
    }),
  );
  await insertInBatches(schema.collections, data.collections);
  await insertInBatches(schema.products, data.products);
  await insertInBatches(schema.productCollections, data.productCollections);
  await insertInBatches(schema.variants, data.variants);
  await insertInBatches(schema.productImages, data.productImages);
  await insertInBatches(schema.addresses, data.addresses);
  await insertInBatches(schema.discounts, data.discounts);
  await insertInBatches(schema.orders, data.orders);
  await insertInBatches(schema.orderItems, data.orderItems);
  await insertInBatches(schema.orderEvents, data.orderEvents);
  await insertInBatches(schema.discountRedemptions, data.discountRedemptions);
  await insertInBatches(schema.inventoryAdjustments, data.inventoryAdjustments);
  await insertInBatches(schema.reviews, data.reviews);
  await insertInBatches(schema.customerNotes, data.customerNotes);
  await insertInBatches(schema.customerTags, data.customerTags);
  await insertInBatches(schema.signInEvents, data.signInEvents);
  await insertInBatches(schema.wishlistItems, data.wishlistItems);
  await insertInBatches(schema.newsletterSubscribers, data.newsletterSubscribers);
  await insertInBatches(schema.auditLogs, data.auditLogs);
  await insertInBatches(schema.storeSettings, [data.storeSettings]);
  const analytics = generateAnalytics({
    seed: SEED,
    now: seededAt,
    orders: data.orders,
    orderItems: data.orderItems,
    productIds: data.products.flatMap((product) =>
      product.id && product.status === "PUBLISHED" ? [product.id] : [],
    ),
  });
  await insertInBatches(schema.analyticsEvents, analytics);

  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  process.stdout.write(
    [
      `Seeded in ${seconds}s:`,
      `  ${data.products.length} products, ${data.variants.length} variants`,
      `  ${data.users.length} users, ${data.orders.length} orders, ${data.reviews.length} reviews`,
      `  ${analytics.length} analytics events over ${ANALYTICS_DAYS} days`,
      "",
      `Demo accounts (password ${DEMO_PASSWORD}):`,
      ...Object.values(demoAccounts).map((account) => `  ${account.role.padEnd(8)} ${account.email}`),
    ].join("\n") + "\n",
  );
}

try {
  await main();
} finally {
  await pool.end();
}
