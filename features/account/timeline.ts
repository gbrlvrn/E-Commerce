import type { OrderEventType } from "@/db/schema/enums";

import type { OrderStatus } from "../orders/status";

export interface OrderTimelineEvent {
  id: string;
  type: OrderEventType;
  toStatus: OrderStatus | null;
  message: string | null;
  createdAt: Date;
}

export type StepState = "done" | "current" | "upcoming";

export interface ProgressStep {
  key: "placed" | "paid" | "packed" | "shipped" | "delivered";
  label: string;
  state: StepState;
  at: Date | null;
}

const steps: { key: ProgressStep["key"]; label: string; reachedBy: OrderStatus | null }[] = [
  { key: "placed", label: "Placed", reachedBy: null },
  { key: "paid", label: "Paid", reachedBy: "PAID" },
  { key: "packed", label: "Packed", reachedBy: "FULFILLED" },
  { key: "shipped", label: "Shipped", reachedBy: "SHIPPED" },
  { key: "delivered", label: "Delivered", reachedBy: "DELIVERED" },
];

const progressIndex: Record<OrderStatus, number> = {
  PENDING: 0,
  PAID: 1,
  FULFILLED: 2,
  SHIPPED: 3,
  DELIVERED: 4,
  CANCELLED: -1,
  REFUNDED: -1,
};

export interface OrderProgress {
  /** The five-step bar, or null when the order ended early (cancelled or refunded). */
  steps: ProgressStep[] | null;
  /** How far the order got before it ended, for the "Cancelled after payment" line. */
  endedAfter: ProgressStep["key"] | null;
}

/**
 * The progress bar for an order. Timestamps come from the matching status
 * events, so a step shows when it actually happened; the current step is the
 * furthest one reached.
 */
export function orderProgress(
  status: OrderStatus,
  placedAt: Date,
  events: OrderTimelineEvent[],
): OrderProgress {
  const reachedAt = (target: OrderStatus | null): Date | null =>
    target === null
      ? placedAt
      : (events.find((event) => event.type === "STATUS_CHANGED" && event.toStatus === target)?.createdAt ??
        null);

  const index = progressIndex[status];
  if (index < 0) {
    // Last step reached before the order was cancelled or refunded.
    let endedAfter: ProgressStep["key"] = "placed";
    for (const step of steps) if (step.reachedBy && reachedAt(step.reachedBy)) endedAfter = step.key;
    return { steps: null, endedAfter };
  }

  return {
    endedAfter: null,
    steps: steps.map((step, position) => ({
      key: step.key,
      label: step.label,
      state: position < index ? "done" : position === index ? "current" : "upcoming",
      at: position <= index ? reachedAt(step.reachedBy) : null,
    })),
  };
}

/** A timeline line for the customer: the event's own message, or a sensible fallback. */
export function eventLabel(event: OrderTimelineEvent): string {
  if (event.message) return event.message;
  switch (event.type) {
    case "CREATED":
      return "Order placed";
    case "TRACKING_ADDED":
      return "Tracking number added";
    case "REFUNDED":
      return "Refund issued";
    case "STATUS_CHANGED":
      switch (event.toStatus) {
        case "PAID":
          return "Payment received";
        case "FULFILLED":
          return "Packed and ready to ship";
        case "SHIPPED":
          return "Handed to the courier";
        case "DELIVERED":
          return "Delivered";
        case "CANCELLED":
          return "Order cancelled";
        case "REFUNDED":
          return "Order refunded";
        default:
          return "Status updated";
      }
    default:
      return "Order updated";
  }
}
