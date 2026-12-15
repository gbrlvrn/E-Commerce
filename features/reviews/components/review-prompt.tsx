import Link from "next/link";

import { getCurrentUser } from "@/lib/auth/session";

import { getReviewEligibility } from "../queries";
import { RatingStars } from "../../catalog/components/rating-stars";
import { ReviewItemButton } from "./review-item-button";

/**
 * The per-customer part of a product's reviews: a sign-in nudge, the review
 * button for verified buyers, and their own review while it awaits moderation
 * (visible only to them). Dynamic, so the product page streams it in.
 */
export async function ReviewPrompt({
  productId,
  productName,
  slug,
}: {
  productId: string;
  productName: string;
  slug: string;
}) {
  const user = await getCurrentUser();
  const eligibility = await getReviewEligibility(user, productId);

  switch (eligibility.kind) {
    case "signed-out":
      return (
        <p className="text-sm text-ink-muted">
          Bought this piece?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(`/products/${slug}#reviews`)}`}
            className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
          >
            Sign in to review it
          </Link>
          .
        </p>
      );
    case "not-purchased":
      return null;
    case "awaiting-delivery":
      return <p className="text-sm text-ink-muted">You can review this piece once your order arrives.</p>;
    case "can-review":
      return <ReviewItemButton productId={productId} productName={productName} existing={null} />;
    case "reviewed": {
      const { review } = eligibility;
      return (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
          <p className="text-sm font-medium">Your review</p>
          {review.status !== "APPROVED" ? (
            <div className="flex flex-col gap-1">
              <RatingStars value={review.rating} />
              <span className="sr-only">Rated {review.rating} out of 5</span>
              <p className="text-sm font-medium">{review.title}</p>
              <p className="line-clamp-3 text-sm text-ink-muted">{review.body}</p>
              <p className="text-xs text-ink-muted">Only you can see this until the studio approves it.</p>
            </div>
          ) : null}
          <ReviewItemButton productId={productId} productName={productName} existing={review} />
        </div>
      );
    }
  }
}
