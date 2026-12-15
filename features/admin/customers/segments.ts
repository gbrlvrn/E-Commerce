/**
 * Customer segments are computed from orders and store settings, never stored,
 * so they are always current. Tags are the manual counterpart.
 */

export const SEGMENTS = ["vip", "at-risk", "new"] as const;
export type Segment = (typeof SEGMENTS)[number];

export const SEGMENT_LABELS: Record<Segment, string> = { vip: "VIP", "at-risk": "At risk", new: "New" };

/** A customer counts as new for this many days after creating their account. */
export const NEW_CUSTOMER_DAYS = 30;

export interface SegmentRules {
  /** VIP: lifetime value strictly above this. */
  vipLifetimeValueCents: number;
  /** At risk: has ordered before, but not in this many days. */
  atRiskDays: number;
}

export interface SegmentInput {
  lifetimeValueCents: number;
  orderCount: number;
  lastOrderAt: Date | null;
  createdAt: Date;
}

const DAY_MS = 86_400_000;

export function segmentsFor(customer: SegmentInput, rules: SegmentRules, now: Date): Segment[] {
  const segments: Segment[] = [];
  if (customer.lifetimeValueCents > rules.vipLifetimeValueCents) segments.push("vip");
  if (
    customer.orderCount > 0 &&
    customer.lastOrderAt &&
    now.getTime() - customer.lastOrderAt.getTime() > rules.atRiskDays * DAY_MS
  ) {
    segments.push("at-risk");
  }
  if (now.getTime() - customer.createdAt.getTime() <= NEW_CUSTOMER_DAYS * DAY_MS) segments.push("new");
  return segments;
}
