/**
 * Turns a completed Stripe Checkout Session into the rows for an order. Pure:
 * the webhook passes in the session, its line items and the variant
 * snapshots it read from the database, so every rule here is unit tested.
 *
 * Amounts come from Stripe (what the customer was actually charged), never
 * from the current catalog: a price edited after checkout started doesn't
 * change what this order says they paid.
 */
import type { AddressSnapshot } from "@/db/schema/commerce";

import { vatIncluded } from "../cart/pricing";

export interface SessionSnapshot {
  id: string;
  paymentIntentId: string | null;
  paymentStatus: "paid" | "unpaid" | "no_payment_required";
  currency: string;
  email: string | null;
  phone: string | null;
  shipping: {
    name: string | null;
    address: {
      line1: string | null;
      line2: string | null;
      city: string | null;
      state: string | null;
      postalCode: string | null;
      country: string | null;
    };
  } | null;
  amountSubtotal: number;
  amountDiscount: number;
  amountShipping: number;
  amountTotal: number;
  metadata: Record<string, string>;
}

export interface SessionLine {
  variantId: string | null;
  quantity: number;
  /** Price per unit charged, in cents. */
  unitAmount: number;
}

export interface VariantSnapshot {
  productId: string;
  productName: string;
  variantTitle: string;
  sku: string;
  imageUrl: string | null;
}

export interface OrderDraft {
  order: {
    userId: string | null;
    email: string;
    status: "PENDING" | "PAID";
    currency: string;
    subtotalCents: number;
    discountCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    discountId: string | null;
    discountCode: string | null;
    stripeSessionId: string;
    stripePaymentIntentId: string | null;
    shippingAddress: AddressSnapshot;
    paidAt: Date | null;
  };
  items: {
    productId: string | null;
    variantId: string | null;
    productName: string;
    variantTitle: string;
    sku: string;
    imageUrl: string | null;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }[];
  /** Quantities to take out of stock, per variant. */
  stock: { variantId: string; quantity: number }[];
  /** Things staff should look at. The order is still created: the customer has paid. */
  warnings: string[];
}

export class OrderDraftError extends Error {}

/** Checkout metadata keys, shared with the Server Action that creates the session. */
export const sessionMetadataKeys = {
  userId: "userId",
  discountId: "discountId",
  discountCode: "discountCode",
  /** The anonymous analytics visitor, so the order counts as that visit's conversion. */
  visitorId: "visitorId",
} as const;

export function buildOrderDraft(
  session: SessionSnapshot,
  lines: SessionLine[],
  variants: ReadonlyMap<string, VariantSnapshot>,
  paidAt: Date,
): OrderDraft {
  if (!session.email) throw new OrderDraftError(`Session ${session.id} has no customer email.`);
  if (!session.shipping) throw new OrderDraftError(`Session ${session.id} has no shipping address.`);
  if (lines.length === 0) throw new OrderDraftError(`Session ${session.id} has no line items.`);

  const warnings: string[] = [];
  const items: OrderDraft["items"] = [];
  const stock = new Map<string, number>();

  for (const line of lines) {
    const snapshot = line.variantId ? variants.get(line.variantId) : undefined;
    if (!line.variantId || !snapshot) {
      throw new OrderDraftError(
        `Session ${session.id} has a line for an unknown variant (${line.variantId ?? "none"}).`,
      );
    }
    items.push({
      productId: snapshot.productId,
      variantId: line.variantId,
      productName: snapshot.productName,
      variantTitle: snapshot.variantTitle,
      sku: snapshot.sku,
      imageUrl: snapshot.imageUrl,
      unitPriceCents: line.unitAmount,
      quantity: line.quantity,
      lineTotalCents: line.unitAmount * line.quantity,
    });
    stock.set(line.variantId, (stock.get(line.variantId) ?? 0) + line.quantity);
  }

  const itemsTotal = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  if (itemsTotal !== session.amountSubtotal) {
    warnings.push(
      `Line items add up to ${itemsTotal} but Stripe's subtotal is ${session.amountSubtotal} (cents).`,
    );
  }

  const { address, name } = session.shipping;
  const metadata = session.metadata;
  const paid = session.paymentStatus !== "unpaid";

  return {
    order: {
      userId: metadata[sessionMetadataKeys.userId] || null,
      email: session.email.toLowerCase(),
      status: paid ? "PAID" : "PENDING",
      currency: session.currency.toUpperCase(),
      subtotalCents: session.amountSubtotal,
      discountCents: session.amountDiscount,
      shippingCents: session.amountShipping,
      taxCents: vatIncluded(session.amountTotal),
      totalCents: session.amountTotal,
      discountId: metadata[sessionMetadataKeys.discountId] || null,
      discountCode: metadata[sessionMetadataKeys.discountCode] || null,
      stripeSessionId: session.id,
      stripePaymentIntentId: session.paymentIntentId,
      shippingAddress: {
        fullName: name ?? "",
        phone: session.phone ?? "",
        line1: address.line1 ?? "",
        ...(address.line2 ? { line2: address.line2 } : {}),
        city: address.city ?? "",
        province: address.state ?? "",
        postalCode: address.postalCode ?? "",
        country: address.country ?? "PH",
      },
      paidAt: paid ? paidAt : null,
    },
    items,
    stock: [...stock].map(([variantId, quantity]) => ({ variantId, quantity })),
    warnings,
  };
}
