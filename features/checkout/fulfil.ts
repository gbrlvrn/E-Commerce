import "server-only";

import { eq, inArray, sql } from "drizzle-orm";
import { after } from "next/server";
import { revalidateTag } from "next/cache";

import { db } from "@/db/client";
import {
  cartItems,
  carts,
  discountRedemptions,
  discounts,
  inventoryAdjustments,
  orderEvents,
  orderItems,
  orders,
  productImages,
  products,
  variants,
} from "@/db/schema";
import { env } from "@/lib/env";
import { orderConfirmationEmail } from "@/lib/email/messages";
import { sendEmail } from "@/lib/email/send";
import { getStripe, type Stripe } from "@/lib/stripe";

import { recordEvent } from "../analytics/track";
import { isVisitorId } from "../analytics/visitor";
import { catalogTags } from "../catalog/cache";
import { customerDiscountUses } from "../cart/server";
import {
  buildOrderDraft,
  sessionMetadataKeys,
  type SessionLine,
  type SessionSnapshot,
  type VariantSnapshot,
} from "./order-from-session";

/**
 * Creates the order for a paid Checkout Session. Called by the Stripe webhook
 * and, as a fallback, by the success page; both may run for the same session,
 * so it is idempotent on the unique stripeSessionId: the second call finds the
 * order and returns it.
 */

export interface FulfilResult {
  orderNumber: string;
  created: boolean;
}

function toSnapshot(session: Stripe.Checkout.Session): SessionSnapshot {
  const shipping = session.collected_information?.shipping_details ?? null;
  const paymentIntent = session.payment_intent;
  return {
    id: session.id,
    paymentIntentId: typeof paymentIntent === "string" ? paymentIntent : (paymentIntent?.id ?? null),
    // "unpaid" for delayed payment methods; anything else Stripe adds later is treated as unpaid too.
    paymentStatus:
      session.payment_status === "paid"
        ? "paid"
        : session.payment_status === "no_payment_required"
          ? "no_payment_required"
          : "unpaid",
    currency: session.currency ?? "php",
    email: session.customer_details?.email ?? session.customer_email ?? null,
    phone: session.customer_details?.phone ?? null,
    shipping: shipping
      ? {
          name: shipping.name,
          address: {
            line1: shipping.address.line1,
            line2: shipping.address.line2,
            city: shipping.address.city,
            state: shipping.address.state,
            postalCode: shipping.address.postal_code,
            country: shipping.address.country,
          },
        }
      : null,
    amountSubtotal: session.amount_subtotal ?? 0,
    amountDiscount: session.total_details?.amount_discount ?? 0,
    amountShipping: session.total_details?.amount_shipping ?? 0,
    amountTotal: session.amount_total ?? 0,
    metadata: session.metadata ?? {},
  };
}

function toLines(session: Stripe.Checkout.Session): SessionLine[] {
  return (session.line_items?.data ?? []).map((item) => {
    const product = item.price?.product;
    const metadata =
      product && typeof product === "object" && !("deleted" in product && product.deleted)
        ? product.metadata
        : {};
    return {
      variantId: metadata.variantId ?? null,
      quantity: item.quantity ?? 0,
      unitAmount: item.price?.unit_amount ?? 0,
    };
  });
}

async function loadSnapshots(variantIds: string[]): Promise<Map<string, VariantSnapshot>> {
  if (variantIds.length === 0) return new Map();
  const rows = await db
    .select({
      variantId: variants.id,
      productId: products.id,
      productName: products.name,
      variantTitle: variants.title,
      sku: variants.sku,
    })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(inArray(variants.id, variantIds));
  const images = await db
    .select({
      productId: productImages.productId,
      variantId: productImages.variantId,
      url: productImages.url,
      position: productImages.position,
    })
    .from(productImages)
    .where(inArray(productImages.productId, [...new Set(rows.map((row) => row.productId))]));
  return new Map(
    rows.map((row) => {
      const own = images
        .filter((image) => image.productId === row.productId)
        .sort((a, b) => a.position - b.position);
      const image = own.find((candidate) => candidate.variantId === row.variantId) ?? own[0];
      return [row.variantId, { ...row, imageUrl: image?.url ?? null }];
    }),
  );
}

async function existingOrder(sessionId: string) {
  const [row] = await db
    .select({ number: orders.number })
    .from(orders)
    .where(eq(orders.stripeSessionId, sessionId))
    .limit(1);
  return row ?? null;
}

export async function fulfilCheckoutSession(sessionId: string): Promise<FulfilResult | null> {
  const found = await existingOrder(sessionId);
  if (found) return { orderNumber: found.number, created: false };

  const session = await getStripe().checkout.sessions.retrieve(sessionId, {
    expand: ["line_items.data.price.product"],
  });
  if (session.status !== "complete") return null;

  const snapshot = toSnapshot(session);
  const lines = toLines(session);
  const draft = buildOrderDraft(
    snapshot,
    lines,
    await loadSnapshots(lines.flatMap((line) => (line.variantId ? [line.variantId] : []))),
    new Date(),
  );

  // Guests' per-customer limits can only be checked now that Stripe has their email.
  if (draft.order.discountId) {
    const [discount] = await db
      .select({ perCustomerLimit: discounts.perCustomerLimit })
      .from(discounts)
      .where(eq(discounts.id, draft.order.discountId))
      .limit(1);
    if (discount?.perCustomerLimit != null) {
      const uses = await customerDiscountUses(draft.order.discountId, {
        userId: draft.order.userId,
        email: draft.order.email,
      });
      if (uses >= discount.perCustomerLimit) {
        draft.warnings.push(
          `${draft.order.discountCode ?? "The discount"} was already used by this customer ${uses} time(s), past its limit of ${discount.perCustomerLimit}.`,
        );
      }
    }
  }

  const created = await db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values(draft.order)
      .onConflictDoNothing({ target: orders.stripeSessionId })
      .returning({ id: orders.id, number: orders.number });
    // Another call created it a moment ago: nothing more to do.
    if (!order) return null;

    await tx.insert(orderItems).values(draft.items.map((item) => ({ ...item, orderId: order.id })));

    const events: (typeof orderEvents.$inferInsert)[] = [
      {
        orderId: order.id,
        type: "CREATED",
        toStatus: "PENDING",
        message: "Order placed",
        customerVisible: true,
      },
    ];
    if (draft.order.status === "PAID") {
      events.push({
        orderId: order.id,
        type: "STATUS_CHANGED",
        fromStatus: "PENDING",
        toStatus: "PAID",
        message: "Payment received",
        customerVisible: true,
        metadata: { stripePaymentIntentId: draft.order.stripePaymentIntentId },
      });
    }

    // Take stock, with the rows locked so two orders can't read the same count.
    // A race with another buyer can still leave too little: the customer has
    // paid either way, so the order stands and staff are told to review it.
    const locked = await tx
      .select({ id: variants.id, sku: variants.sku, stock: variants.stock })
      .from(variants)
      .where(
        inArray(
          variants.id,
          draft.stock.map((line) => line.variantId),
        ),
      )
      .for("update");
    for (const line of draft.stock) {
      const row = locked.find((candidate) => candidate.id === line.variantId);
      if (!row) continue;
      const stockAfter = Math.max(row.stock - line.quantity, 0);
      if (row.stock < line.quantity) {
        draft.warnings.push(
          `Oversold ${row.sku}: ${line.quantity} ordered but only ${row.stock} in stock. Needs review.`,
        );
      }
      await tx
        .update(variants)
        .set({ stock: stockAfter, updatedAt: new Date() })
        .where(eq(variants.id, row.id));
      await tx.insert(inventoryAdjustments).values({
        variantId: row.id,
        delta: stockAfter - row.stock,
        stockAfter,
        reason: "ORDER",
        orderId: order.id,
        note: `Order ${order.number}`,
      });
    }

    if (draft.order.discountId) {
      await tx.insert(discountRedemptions).values({
        discountId: draft.order.discountId,
        orderId: order.id,
        userId: draft.order.userId,
        email: draft.order.email,
        amountCents: draft.order.discountCents,
      });
      await tx
        .update(discounts)
        .set({ usageCount: sql`${discounts.usageCount} + 1`, updatedAt: new Date() })
        .where(eq(discounts.id, draft.order.discountId));
    }

    for (const warning of draft.warnings) {
      events.push({ orderId: order.id, type: "NOTE_ADDED", message: warning, customerVisible: false });
    }
    await tx.insert(orderEvents).values(events);

    const visitorId = session.metadata?.[sessionMetadataKeys.visitorId];
    if (isVisitorId(visitorId)) {
      await recordEvent({ visitorId, type: "ORDER_PLACED", orderId: order.id }, tx);
    }

    if (draft.order.userId) {
      const [cart] = await tx
        .select({ id: carts.id })
        .from(carts)
        .where(eq(carts.userId, draft.order.userId))
        .limit(1);
      if (cart) {
        await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
        await tx
          .update(carts)
          .set({ discountCode: null, updatedAt: new Date() })
          .where(eq(carts.id, cart.id));
      }
    }
    return order;
  });

  if (!created) {
    const raced = await existingOrder(sessionId);
    return raced ? { orderNumber: raced.number, created: false } : null;
  }

  after(async () => {
    revalidateTag(catalogTags.catalog, "max");
    await sendConfirmation(created.id, created.number, draft, snapshot.shipping?.name ?? "");
  });
  return { orderNumber: created.number, created: true };
}

async function sendConfirmation(
  orderId: string,
  number: string,
  draft: ReturnType<typeof buildOrderDraft>,
  customerName: string,
) {
  const message = await orderConfirmationEmail({
    number,
    customerName: customerName || draft.order.shippingAddress.fullName,
    items: draft.items,
    subtotalCents: draft.order.subtotalCents,
    discountCents: draft.order.discountCents,
    discountCode: draft.order.discountCode,
    shippingCents: draft.order.shippingCents,
    taxCents: draft.order.taxCents,
    totalCents: draft.order.totalCents,
    address: draft.order.shippingAddress,
    orderUrl: `${env.NEXT_PUBLIC_SITE_URL}/account/orders/${number}`,
  });
  await sendEmail({ to: draft.order.email, ...message });
  await db.insert(orderEvents).values({
    orderId,
    type: "EMAIL_SENT",
    message: "Order confirmation emailed",
    customerVisible: false,
  });
}
