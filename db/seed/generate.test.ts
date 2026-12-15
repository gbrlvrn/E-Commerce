// @vitest-environment node
import { describe, expect, it } from "vitest";

import { demoAccounts } from "@/lib/auth/demo";

import { FLAT_SHIPPING_CENTS, FREE_SHIPPING_THRESHOLD_CENTS, generateSeed, manilaMonth } from "./generate";

const now = new Date("2026-12-10T04:00:00Z");
const data = generateSeed({ seed: 20_240_517, now });

describe("generateSeed", () => {
  it("is deterministic for the same seed and date", () => {
    const again = generateSeed({ seed: 20_240_517, now });
    expect(again.orders.map((order) => order.totalCents)).toEqual(
      data.orders.map((order) => order.totalCents),
    );
    expect(again.users.map((user) => user.email)).toEqual(data.users.map((user) => user.email));
  });

  it("builds the full catalog with unique SKUs", () => {
    expect(data.collections).toHaveLength(4);
    expect(data.products).toHaveLength(24);
    const skus = data.variants.map((variant) => variant.sku);
    expect(new Set(skus).size).toBe(skus.length);
  });

  it("gives every product at least two photos, each with alt text", () => {
    for (const product of data.products) {
      const images = data.productImages.filter((image) => image.productId === product.id);
      expect(images.length, product.slug).toBeGreaterThanOrEqual(2);
      for (const image of images) {
        expect(image.alt.trim().length, product.slug).toBeGreaterThan(10);
        expect(image.url.startsWith("https://images.unsplash.com/"), product.slug).toBe(true);
      }
    }
    for (const collection of data.collections) expect(collection.imageAlt?.trim()).toBeTruthy();
  });

  it("never sells a product before it launched", () => {
    const launched = new Map(data.products.map((product) => [product.id, product.publishedAt]));
    const placedAt = new Map(data.orders.map((order) => [order.id, order.createdAt]));
    for (const item of data.orderItems) {
      const launch = item.productId ? launched.get(item.productId) : undefined;
      const placed = placedAt.get(item.orderId);
      expect(launch, item.productName).toBeInstanceOf(Date);
      expect(placed, item.productName).toBeInstanceOf(Date);
      if (launch && placed)
        expect(placed.getTime(), item.productName).toBeGreaterThanOrEqual(launch.getTime());
    }
  });

  it("snapshots the product photo onto order lines", () => {
    expect(data.orderItems.every((item) => item.imageUrl?.startsWith("https://images.unsplash.com/"))).toBe(
      true,
    );
  });

  it("creates the three demo accounts with the right roles", () => {
    for (const account of Object.values(demoAccounts)) {
      expect(data.users.find((user) => user.email === account.email)?.role).toBe(account.role);
    }
  });

  it("only uses reserved example domains for generated customers", () => {
    const generated = data.users.filter((user) => !user.email.endsWith("@demo.com"));
    for (const user of generated) expect(user.email).toMatch(/@example\.(com|net|org)$/);
  });

  it("peaks in December and May", () => {
    const counts = Array.from({ length: 12 }, () => 0);
    for (const order of data.orders) {
      const month = manilaMonth(order.createdAt as Date);
      counts[month] = (counts[month] ?? 0) + 1;
    }
    const sorted = [...counts].sort((a, b) => a - b);
    const median = ((sorted[5] ?? 0) + (sorted[6] ?? 0)) / 2;
    expect(counts[11]).toBeGreaterThan(median * 1.4);
    expect(counts[4]).toBeGreaterThan(median);
    expect(counts[11]).toBe(Math.max(...counts));
  });

  it("keeps every order's money consistent", () => {
    for (const order of data.orders) {
      const items = data.orderItems.filter((item) => item.orderId === order.id);
      const subtotal = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
      expect(order.subtotalCents).toBe(subtotal);
      const afterDiscount = subtotal - (order.discountCents ?? 0);
      expect(order.shippingCents).toBe(
        afterDiscount >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS,
      );
      expect(order.totalCents).toBe(afterDiscount + (order.shippingCents ?? 0));
      // 12% VAT is included in the total, not added on top.
      expect(order.taxCents).toBe(Math.round((order.totalCents * 0.12) / 1.12));
    }
  });

  it("never sets a timestamp in the future", () => {
    for (const order of data.orders) {
      for (const field of [
        "createdAt",
        "paidAt",
        "shippedAt",
        "deliveredAt",
        "cancelledAt",
        "refundedAt",
      ] as const) {
        const value = order[field];
        if (value) expect(value.getTime()).toBeLessThanOrEqual(now.getTime());
      }
    }
    for (const review of data.reviews)
      expect((review.createdAt as Date).getTime()).toBeLessThanOrEqual(now.getTime());
  });

  it("replays the inventory ledger to each variant's stock without going negative", () => {
    for (const variant of data.variants) {
      const ledger = data.inventoryAdjustments
        .filter((entry) => entry.variantId === variant.id)
        .sort((a, b) => (a.createdAt as Date).getTime() - (b.createdAt as Date).getTime());
      let stock = 0;
      for (const entry of ledger) {
        stock += entry.delta;
        expect(entry.stockAfter).toBe(stock);
        expect(stock).toBeGreaterThanOrEqual(0);
      }
      expect(variant.stock).toBe(stock);
    }
    expect(data.variants.some((variant) => variant.stock === 0)).toBe(true);
    expect(data.variants.some((variant) => (variant.stock ?? 0) > 0 && (variant.stock ?? 0) <= 5)).toBe(true);
  });

  it("gives the demo customer orders in several stages", () => {
    const customerId = data.demo.customerId;
    const statuses = new Set(
      data.orders.filter((order) => order.userId === customerId).map((order) => order.status),
    );
    expect(statuses).toContain("DELIVERED");
    expect(statuses).toContain("SHIPPED");
    expect(statuses.size).toBeGreaterThanOrEqual(3);
  });

  it("writes at most one review per customer and product, from delivered orders", () => {
    expect(data.reviews.length).toBe(80);
    const keys = data.reviews.map((review) => `${review.userId}:${review.productId}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const review of data.reviews) {
      expect(review.rating).toBeGreaterThanOrEqual(1);
      expect(review.rating).toBeLessThanOrEqual(5);
      expect(data.orders.find((order) => order.id === review.orderId)?.deliveredAt).toBeTruthy();
    }
    expect(data.reviews.some((review) => review.status === "PENDING")).toBe(true);
  });

  it("counts discount usage from paid redemptions", () => {
    for (const discount of data.discounts) {
      const redemptions = data.discountRedemptions.filter(
        (redemption) => redemption.discountId === discount.id,
      );
      expect(discount.usageCount).toBe(redemptions.length);
    }
    const holiday = data.discounts.find((discount) => discount.code === "HOLIDAY20");
    expect((holiday?.endsAt as Date).getTime()).toBeLessThan(now.getTime());
  });
});
