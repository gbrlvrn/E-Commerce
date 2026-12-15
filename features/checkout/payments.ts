import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { after } from "next/server";

import { db } from "@/db/client";
import { inventoryAdjustments, orderEvents, orderItems, orders, variants } from "@/db/schema";

import { notifyBackInStockQuietly } from "../catalog/back-in-stock";
import { canTransition } from "../orders/status";

/**
 * Settles orders paid with a delayed method (the session completed unpaid).
 * Success moves PENDING to PAID; failure cancels it and puts the stock back.
 * Repeated events find the order already moved and do nothing.
 */
export async function markSessionPaid(sessionId: string, succeeded: boolean) {
  await db.transaction(async (tx) => {
    const [order] = await tx
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.stripeSessionId, sessionId))
      .for("update")
      .limit(1);
    const to = succeeded ? "PAID" : "CANCELLED";
    if (!order || !canTransition(order.status, to)) return;
    const now = new Date();
    await tx
      .update(orders)
      .set(
        succeeded
          ? { status: to, paidAt: now, updatedAt: now }
          : { status: to, cancelledAt: now, updatedAt: now },
      )
      .where(and(eq(orders.id, order.id), eq(orders.status, order.status)));
    if (!succeeded) {
      const items = await tx
        .select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));
      const restockedIds = items.flatMap((item) => (item.variantId ? [item.variantId] : []));
      // Once the webhook has answered; if this transaction rolls back the stock is unchanged and nothing is sent.
      after(() => notifyBackInStockQuietly(restockedIds));
      for (const item of items) {
        if (!item.variantId) continue;
        const [restocked] = await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} + ${item.quantity}`, updatedAt: now })
          .where(eq(variants.id, item.variantId))
          .returning({ stock: variants.stock });
        if (!restocked) continue;
        await tx.insert(inventoryAdjustments).values({
          variantId: item.variantId,
          delta: item.quantity,
          stockAfter: restocked.stock,
          reason: "CANCELLATION",
          orderId: order.id,
          note: "Payment failed",
        });
      }
    }
    await tx.insert(orderEvents).values({
      orderId: order.id,
      type: "STATUS_CHANGED",
      fromStatus: order.status,
      toStatus: to,
      message: succeeded ? "Payment received" : "Payment failed, so the order was cancelled",
      customerVisible: true,
    });
  });
}
