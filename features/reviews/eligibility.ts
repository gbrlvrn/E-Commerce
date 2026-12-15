export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

/** How a review's status reads to its author. */
export const reviewStatusBadge = {
  PENDING: { label: "Awaiting moderation", tone: "warning" },
  APPROVED: { label: "Published", tone: "success" },
  REJECTED: { label: "Not published", tone: "neutral" },
} as const satisfies Record<ReviewStatus, { label: string; tone: string }>;

export interface ExistingReview {
  id: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
}

export type ReviewEligibility =
  | { kind: "signed-out" }
  | { kind: "not-purchased" }
  /** Bought but not delivered yet: reviews open on delivery. */
  | { kind: "awaiting-delivery" }
  | { kind: "can-review"; orderId: string }
  | { kind: "reviewed"; orderId: string | null; review: ExistingReview };

/**
 * Whether a customer may review a product. Only a delivered order containing
 * it counts as a verified purchase; anything else is refused on the server
 * whatever the form sends.
 */
export function reviewEligibility(input: {
  signedIn: boolean;
  deliveredOrderId: string | null;
  hasUndeliveredOrder: boolean;
  existing: ExistingReview | null;
}): ReviewEligibility {
  if (!input.signedIn) return { kind: "signed-out" };
  if (input.existing) return { kind: "reviewed", orderId: input.deliveredOrderId, review: input.existing };
  if (input.deliveredOrderId) return { kind: "can-review", orderId: input.deliveredOrderId };
  return input.hasUndeliveredOrder ? { kind: "awaiting-delivery" } : { kind: "not-purchased" };
}
