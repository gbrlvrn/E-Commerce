"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";

import { db, type Transaction } from "@/db/client";
import { inventoryAdjustments, orderEvents, orderItems, orders, variants } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth/session";
import { env, isServiceConfigured } from "@/lib/env";
import { shippingUpdateEmail } from "@/lib/email/messages";
import { sendEmail } from "@/lib/email/send";
import { fail, fieldErrorsFrom, ok, type Result } from "@/lib/result";
import { getStripe, type Stripe } from "@/lib/stripe";
import { orderNoteSchema, refundSchema, statusChangeSchema, trackingSchema } from "@/lib/validations/order";

import { notifyBackInStockQuietly } from "../../catalog/back-in-stock";
import { catalogTags } from "../../catalog/cache";
import { recordAudit } from "../audit";
import { adminActor } from "../guard";
import { canRefund, timestampFor, transitionCopy, transitionError } from "./workflow";

type Order = typeof orders.$inferSelect;

/** Loads and locks the order so two staff can't move it at the same time. */
async function lockOrder(tx: Transaction, number: string): Promise<Order | undefined> {
  const [order] = await tx.select().from(orders).where(eq(orders.number, number)).for("update");
  return order;
}

/** Puts an order's items back on the shelf and writes the ledger. */
async function restock(tx: Transaction, order: Order, actor: CurrentUser, reason: "CANCELLATION" | "RETURN") {
  const items = await tx
    .select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  const lines = items.flatMap((item) =>
    item.variantId ? [{ variantId: item.variantId, quantity: item.quantity }] : [],
  );
  if (lines.length === 0) return;
  after(() => notifyBackInStockQuietly(lines.map((line) => line.variantId)));
  const locked = await tx
    .select({ id: variants.id, stock: variants.stock })
    .from(variants)
    .where(
      inArray(
        variants.id,
        lines.map((line) => line.variantId),
      ),
    )
    .for("update");
  for (const line of lines) {
    const row = locked.find((candidate) => candidate.id === line.variantId);
    if (!row) continue;
    const stockAfter = row.stock + line.quantity;
    row.stock = stockAfter;
    await tx
      .update(variants)
      .set({ stock: stockAfter, updatedAt: new Date() })
      .where(eq(variants.id, row.id));
    await tx.insert(inventoryAdjustments).values({
      variantId: row.id,
      delta: line.quantity,
      stockAfter,
      reason,
      orderId: order.id,
      actorId: actor.id,
      note: `${reason === "RETURN" ? "Refund" : "Cancellation"} of ${order.number}`,
    });
  }
}

function refreshOrder(number: string, restocked: boolean) {
  revalidatePath(`/admin/orders/${number}`);
  revalidatePath("/admin/orders");
  if (restocked) revalidateTag(catalogTags.catalog, "max");
}

/** Moves an order one step through the workflow; shipping also records the tracking number and emails the customer. */
export async function changeOrderStatus(input: {
  number: string;
  to: string;
  restock?: boolean;
  carrier?: string;
  trackingNumber?: string;
}): Promise<Result<null, "carrier" | "trackingNumber">> {
  const actor = await adminActor("orders:update");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = statusChangeSchema.safeParse(input);
  if (!parsed.success) return fail("That change isn’t possible.");
  const { number, to, restock: putBack } = parsed.data;

  let tracking: { carrier: string; trackingNumber: string } | null = null;
  if (to === "SHIPPED") {
    const trackingParsed = trackingSchema.safeParse(input);
    if (!trackingParsed.success) {
      return fail(
        "Add the carrier and tracking number.",
        fieldErrorsFrom(trackingParsed.error.issues, ["carrier", "trackingNumber"] as const),
      );
    }
    tracking = trackingParsed.data;
  }

  const outcome = await db.transaction(async (tx) => {
    const order = await lockOrder(tx, number);
    if (!order) return { error: "That order no longer exists." };
    const problem = transitionError({ from: order.status, to, ...tracking });
    if (problem) return { error: problem };

    const now = new Date();
    const stamp = timestampFor(to);
    await tx
      .update(orders)
      .set({
        status: to,
        ...(stamp ? { [stamp]: now } : {}),
        ...(tracking ?? {}),
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    const events: (typeof orderEvents.$inferInsert)[] = [];
    if (tracking) {
      events.push({
        orderId: order.id,
        type: "TRACKING_ADDED",
        message: `${tracking.carrier} tracking number ${tracking.trackingNumber}`,
        customerVisible: true,
        actorId: actor.user.id,
        metadata: tracking,
      });
    }
    events.push({
      orderId: order.id,
      type: "STATUS_CHANGED",
      fromStatus: order.status,
      toStatus: to,
      message: transitionCopy[to].customerMessage,
      customerVisible: true,
      actorId: actor.user.id,
    });
    const restocked = to === "CANCELLED" && putBack;
    if (restocked) await restock(tx, order, actor.user, "CANCELLATION");
    await tx.insert(orderEvents).values(events);
    await recordAudit(tx, actor.user, [
      {
        action: "order.status_changed",
        entityType: "order",
        entityId: order.number,
        before: { status: order.status, carrier: order.carrier, trackingNumber: order.trackingNumber },
        after: { status: to, ...(tracking ?? {}), ...(to === "CANCELLED" ? { restocked } : {}) },
      },
    ]);
    return { order, restocked };
  });

  if ("error" in outcome) return fail(outcome.error ?? "That change isn’t possible.");
  refreshOrder(number, outcome.restocked);

  if (tracking) {
    const { order } = outcome;
    const shipped = tracking;
    after(async () => {
      const message = await shippingUpdateEmail({
        number: order.number,
        customerName: order.shippingAddress.fullName,
        carrier: shipped.carrier,
        trackingNumber: shipped.trackingNumber,
        orderUrl: `${env.NEXT_PUBLIC_SITE_URL}/account/orders/${order.number}`,
      });
      await sendEmail({ to: order.email, ...message });
      await db.insert(orderEvents).values({
        orderId: order.id,
        type: "EMAIL_SENT",
        message: "Shipping update emailed",
        customerVisible: false,
      });
    });
  }
  return ok(null);
}

/** An internal note on the timeline. Customers never see these. */
export async function addOrderNote(input: { number: string; body: string }): Promise<Result<null, "body">> {
  const actor = await adminActor("orders:update");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = orderNoteSchema.safeParse(input);
  if (!parsed.success)
    return fail("Check the note.", fieldErrorsFrom(parsed.error.issues, ["body"] as const));

  const [order] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.number, parsed.data.number));
  if (!order) return fail("That order no longer exists.");
  await db.transaction(async (tx) => {
    await tx.insert(orderEvents).values({
      orderId: order.id,
      type: "NOTE_ADDED",
      message: parsed.data.body,
      customerVisible: false,
      actorId: actor.user.id,
    });
    await recordAudit(tx, actor.user, [
      {
        action: "order.note_added",
        entityType: "order",
        entityId: parsed.data.number,
        after: { note: parsed.data.body },
      },
    ]);
  });
  revalidatePath(`/admin/orders/${parsed.data.number}`);
  return ok(null);
}

function stripeRefundMessage(error: unknown): string {
  const stripeError = error as Partial<Stripe.errors.StripeError> | undefined;
  if (stripeError?.code === "resource_missing") {
    return "Stripe has no record of this payment (seeded demo orders aren’t real Stripe payments). Nothing was refunded.";
  }
  if (stripeError?.code === "charge_already_refunded") {
    return "Stripe says this payment was already refunded. Check the Stripe dashboard before trying again.";
  }
  return "Stripe couldn’t refund this payment. Nothing was changed; try again in a moment.";
}

/**
 * Refunds the full amount through Stripe, then marks the order refunded.
 * Admin only (orders:refund). The Stripe call uses an idempotency key, so a
 * retry after a timeout can't refund twice.
 */
export async function refundOrder(input: {
  number: string;
  reason: string;
  restock: boolean;
}): Promise<Result<null, "reason">> {
  const actor = await adminActor("orders:refund");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = refundSchema.safeParse(input);
  if (!parsed.success)
    return fail("Check the refund details.", fieldErrorsFrom(parsed.error.issues, ["reason"] as const));
  const { number, reason, restock: putBack } = parsed.data;

  const [current] = await db.select().from(orders).where(eq(orders.number, number));
  if (!current) return fail("That order no longer exists.");
  if (!canRefund(current.status)) return fail("Only paid orders that haven’t been refunded can be refunded.");
  if (!current.stripePaymentIntentId) return fail("This order has no Stripe payment to refund.");
  if (!isServiceConfigured("stripe")) {
    return fail(
      "Payments aren’t switched on in this environment. Add Stripe test keys to refund through Stripe.",
    );
  }

  let refundId: string;
  try {
    const refund = await getStripe().refunds.create(
      {
        payment_intent: current.stripePaymentIntentId,
        reason: "requested_by_customer",
        metadata: { orderNumber: number, refundedBy: actor.user.email },
      },
      { idempotencyKey: `refund:${current.id}` },
    );
    refundId = refund.id;
  } catch (error) {
    console.error("[refund] Stripe refund failed", number, error);
    return fail(stripeRefundMessage(error));
  }

  const restocked = await db.transaction(async (tx) => {
    const order = await lockOrder(tx, number);
    // Stripe has refunded; record it even if someone changed the status meanwhile.
    if (!order) return false;
    const now = new Date();
    await tx
      .update(orders)
      .set({ status: "REFUNDED", refundedAt: now, updatedAt: now })
      .where(eq(orders.id, order.id));
    await tx.insert(orderEvents).values([
      {
        orderId: order.id,
        type: "REFUNDED",
        fromStatus: order.status,
        toStatus: "REFUNDED",
        message: "Refunded in full",
        customerVisible: true,
        actorId: actor.user.id,
        metadata: { stripeRefundId: refundId, amountCents: order.totalCents },
      },
      {
        orderId: order.id,
        type: "NOTE_ADDED",
        message: `Refund reason: ${reason}`,
        customerVisible: false,
        actorId: actor.user.id,
      },
    ]);
    const shouldRestock = putBack && order.status !== "REFUNDED";
    if (shouldRestock) await restock(tx, order, actor.user, "RETURN");
    await recordAudit(tx, actor.user, [
      {
        action: "order.refunded",
        entityType: "order",
        entityId: number,
        before: { status: order.status },
        after: {
          status: "REFUNDED",
          amountCents: order.totalCents,
          reason,
          restocked: shouldRestock,
          stripeRefundId: refundId,
        },
      },
    ]);
    return shouldRestock;
  });
  refreshOrder(number, restocked);
  return ok(null);
}
