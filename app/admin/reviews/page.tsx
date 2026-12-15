import type { Metadata } from "next";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { requirePermission } from "@/features/admin/guard";
import { ReviewsTable } from "@/features/admin/reviews/components/reviews-table";
import { listReviews, parseReviewQuery } from "@/features/admin/reviews/queries";
import { getSavedViews } from "@/features/admin/table/view-queries";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  return (
    <>
      <AdminPageHeader
        title="Reviews"
        description="Reviews appear in the store once approved. Waiting reviews are listed first."
      />
      <Suspense fallback={<TableSkeleton />}>
        <Reviews searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reviews({ searchParams }: { searchParams: PageProps<"/admin/reviews">["searchParams"] }) {
  const user = await requirePermission("reviews:moderate");
  const query = parseReviewQuery(await searchParams);
  const [{ rows, total, pending }, savedViews] = await Promise.all([
    listReviews(query),
    getSavedViews(user.id, "reviews"),
  ]);
  return (
    <>
      <p className="mb-4 text-sm text-ink-muted" role="status">
        {pending === 0
          ? "No reviews are waiting."
          : `${pending} ${pending === 1 ? "review is" : "reviews are"} waiting.`}
      </p>
      <ReviewsTable
        rows={rows}
        state={{ ...query, total }}
        filtered={query.q !== "" || query.status !== undefined || query.rating !== undefined}
        savedViews={savedViews}
      />
    </>
  );
}
