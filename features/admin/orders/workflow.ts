import type { OrderStatus } from "@/components/ui/badge";

/**
 * The order status machine. Payment comes only from Stripe (PENDING → PAID is
 * never a staff action), and refunds go through the refund flow, which needs
 * the orders:refund permission. Everything else moves forward one step, or
 * cancels an unpaid order.
 */
const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CANCELLED"],
  PAID: ["FULFILLED"],
  FULFILLED: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

/** Statuses a paid order can be refunded from. */
export const REFUNDABLE: readonly OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return transitions[from];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return transitions[from].includes(to);
}

export function canRefund(status: OrderStatus): boolean {
  return REFUNDABLE.includes(status);
}

/** What staff click, and what the customer's timeline says. */
export const transitionCopy: Record<OrderStatus, { action: string; customerMessage: string }> = {
  PENDING: { action: "Mark pending", customerMessage: "Order placed" },
  PAID: { action: "Mark paid", customerMessage: "Payment received" },
  FULFILLED: { action: "Mark packed", customerMessage: "Packed and ready to ship" },
  SHIPPED: { action: "Mark shipped", customerMessage: "Shipped" },
  DELIVERED: { action: "Mark delivered", customerMessage: "Delivered" },
  CANCELLED: { action: "Cancel order", customerMessage: "Order cancelled" },
  REFUNDED: { action: "Refund", customerMessage: "Refunded" },
};

export interface TransitionInput {
  from: OrderStatus;
  to: OrderStatus;
  trackingNumber?: string | null;
  carrier?: string | null;
}

/** Server-side rule check; returns the message to show, or null when the move is allowed. */
export function transitionError({ from, to, trackingNumber, carrier }: TransitionInput): string | null {
  if (from === to) return "The order is already in that status.";
  if (to === "REFUNDED") return "Use Refund to refund an order: it returns the money through Stripe.";
  if (!canTransition(from, to)) {
    if (from === "PENDING" && to === "PAID") return "Orders are marked paid by Stripe, not by hand.";
    if (to === "CANCELLED") return "A paid order can’t be cancelled. Refund it instead.";
    return `An order can’t go from ${from.toLowerCase()} to ${to.toLowerCase()}.`;
  }
  if (to === "SHIPPED" && (!trackingNumber || !carrier)) return "Add the carrier and tracking number first.";
  return null;
}

/** The timestamp column a status sets, if any. */
export function timestampFor(
  to: OrderStatus,
): "shippedAt" | "deliveredAt" | "cancelledAt" | "refundedAt" | null {
  switch (to) {
    case "SHIPPED":
      return "shippedAt";
    case "DELIVERED":
      return "deliveredAt";
    case "CANCELLED":
      return "cancelledAt";
    case "REFUNDED":
      return "refundedAt";
    default:
      return null;
  }
}

export const CARRIERS = ["LBC", "J&T Express", "Ninja Van", "Grab Express", "Lalamove"] as const;
