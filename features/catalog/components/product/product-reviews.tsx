import { BadgeCheck, MessageSquare } from "lucide-react";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/ui/empty-state";

import type { ProductReview, ReviewSummary } from "../../types";
import { formatRating, RatingStars } from "../rating-stars";
import { ShowMore } from "./show-more";

const dateFormat = new Intl.DateTimeFormat("en-PH", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Manila",
});

function Distribution({ summary }: { summary: ReviewSummary }) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Ratings breakdown">
      {[5, 4, 3, 2, 1].map((stars) => {
        const count = summary.distribution[stars - 1] ?? 0;
        const share = summary.count > 0 ? count / summary.count : 0;
        return (
          <li key={stars} className="grid grid-cols-[48px_1fr_32px] items-center gap-3 text-sm">
            <span className="text-ink-muted">
              {stars} star{stars === 1 ? "" : "s"}
            </span>
            <span className="h-2 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
              <span className="block h-full bg-ink" style={{ width: `${share * 100}%` }} />
            </span>
            <span className="text-right text-ink-muted tabular">
              {count}
              <span className="sr-only"> reviews</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ReviewItem({ review }: { review: ProductReview }) {
  return (
    <article className="flex flex-col gap-3 border-t border-border py-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <RatingStars value={review.rating} />
        <span className="sr-only">Rated {review.rating} out of 5</span>
        <h3 className="text-base font-medium">{review.title}</h3>
      </div>
      <p className="max-w-prose text-base text-ink">{review.body}</p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
        <span>{review.authorName}</span>
        {review.verifiedPurchase ? (
          <span className="inline-flex items-center gap-1 text-success">
            <BadgeCheck aria-hidden="true" size={16} strokeWidth={1.5} />
            Verified buyer
          </span>
        ) : null}
        <time dateTime={review.createdAt}>{dateFormat.format(new Date(review.createdAt))}</time>
      </p>
    </article>
  );
}

const INITIAL_REVIEWS = 4;

export function ProductReviews({
  summary,
  reviews,
  prompt,
}: {
  summary: ReviewSummary | null;
  reviews: ProductReview[];
  /** The signed-in customer's review button or pending review, streamed in. */
  prompt?: ReactNode;
}) {
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="grid scroll-mt-24 gap-12 lg:grid-cols-12"
    >
      <div className="flex flex-col gap-6 lg:col-span-4">
        <h2 id="reviews-heading" className="font-display text-3xl tracking-display">
          Reviews
        </h2>
        {summary ? (
          <>
            <div className="flex items-center gap-4">
              <p className="text-4xl tabular">{formatRating(summary.average)}</p>
              <div className="flex flex-col gap-1">
                <RatingStars value={summary.average} size={20} />
                <p className="text-sm text-ink-muted">
                  <span className="sr-only">Average {formatRating(summary.average)} out of 5, from </span>
                  {summary.count} review{summary.count === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <Distribution summary={summary} />
          </>
        ) : null}
        <p className="text-sm text-ink-muted">
          Only customers who received this piece can review it. Reviews are checked before they appear.
        </p>
        {prompt}
      </div>
      <div className="lg:col-span-8">
        {reviews.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            as="h3"
            title="No reviews yet"
            description="Bought this piece? Once your order arrives, you can review it from your account."
            className="rounded-md border border-border"
          />
        ) : (
          <>
            {reviews.slice(0, INITIAL_REVIEWS).map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
            {reviews.length > INITIAL_REVIEWS ? (
              <ShowMore label={`Show all ${reviews.length} reviews`}>
                {reviews.slice(INITIAL_REVIEWS).map((review) => (
                  <ReviewItem key={review.id} review={review} />
                ))}
              </ShowMore>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
