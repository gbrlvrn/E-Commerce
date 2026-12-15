"use client";

import { BadgeCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ReviewStatus } from "@/db/schema/enums";
import { orderDate } from "@/features/account/format";
import type { SavedView } from "@/features/admin/table/views";
import { RatingStars } from "@/features/catalog/components/rating-stars";

import { moderateReviews } from "../actions";
import type { ReviewRow } from "../queries";

const helper = adminColumnHelper<ReviewRow>();

const STATUS = {
  PENDING: { label: "Waiting", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "neutral" },
} as const satisfies Record<ReviewStatus, { label: string; tone: string }>;

/** Long reviews fold behind a disclosure so the queue stays scannable. */
const FOLD_AT = 220;

function useModerate() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (ids: string[], status: "APPROVED" | "REJECTED", done?: () => void) =>
    startTransition(async () => {
      const result = await moderateReviews({ ids, status });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const { changed } = result.data;
      const verb = status === "APPROVED" ? "approved" : "rejected";
      toast.success(
        changed === 0
          ? `Nothing changed: already ${verb}.`
          : `${changed} ${changed === 1 ? "review" : "reviews"} ${verb}`,
      );
      done?.();
      router.refresh();
    });
  return { pending, run };
}

function RowActions({ row }: { row: ReviewRow }) {
  const { pending, run } = useModerate();
  return (
    <div className="flex justify-end gap-2">
      {row.status !== "APPROVED" ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={pending}
          aria-label={`Approve review “${row.title}”`}
          onClick={() => run([row.id], "APPROVED")}
        >
          Approve
        </Button>
      ) : null}
      {row.status !== "REJECTED" ? (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          aria-label={`Reject review “${row.title}”`}
          onClick={() => run([row.id], "REJECTED")}
        >
          Reject
        </Button>
      ) : null}
    </div>
  );
}

const columns = helper.columns([
  helper.accessor("title", {
    header: "Review",
    enableHiding: false,
    cell: (info) => {
      const row = info.row.original;
      const long = row.body.length > FOLD_AT;
      return (
        <div className="flex max-w-[36rem] min-w-[18rem] flex-col gap-1">
          <p className="flex items-center gap-2">
            <RatingStars value={row.rating} size={12} />
            <span className="sr-only">{row.rating} out of 5 stars.</span>
            <span className="font-medium">{row.title}</span>
          </p>
          {long ? (
            <details className="group text-ink-muted">
              <summary className="cursor-pointer list-none rounded-xs focus-visible:focus-ring">
                <span className="group-open:hidden">{row.body.slice(0, FOLD_AT).trimEnd()}… </span>
                <span className="text-ink underline underline-offset-2 group-open:hidden">Read all</span>
                <span className="hidden text-ink underline underline-offset-2 group-open:inline">
                  Show less
                </span>
              </summary>
              <p className="mt-1 whitespace-pre-line">{row.body}</p>
            </details>
          ) : (
            <p className="whitespace-pre-line text-ink-muted">{row.body}</p>
          )}
        </div>
      );
    },
  }),
  helper.accessor("productName", {
    header: "Product",
    cell: (info) => (
      <Link
        href={`/products/${info.row.original.productSlug}`}
        className="rounded-xs underline-offset-4 hover:underline focus-visible:focus-ring"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  helper.accessor("customerName", {
    header: "Customer",
    cell: (info) => {
      const row = info.row.original;
      return (
        <div className="min-w-[10rem]">
          <Link
            href={`/admin/customers/${row.customerId}`}
            className="rounded-xs underline-offset-4 hover:underline focus-visible:focus-ring"
          >
            {row.customerName}
          </Link>
          {row.verifiedPurchase ? (
            <p className="flex items-center gap-1 text-xs text-ink-muted">
              <BadgeCheck aria-hidden="true" size={12} strokeWidth={1.5} />
              Verified buyer
            </p>
          ) : null}
        </div>
      );
    },
  }),
  helper.accessor("rating", {
    header: "Rating",
    cell: (info) => <span className="font-mono tabular">{info.getValue()}</span>,
  }),
  helper.accessor("status", {
    header: "Status",
    cell: (info) => <Badge tone={STATUS[info.getValue()].tone}>{STATUS[info.getValue()].label}</Badge>,
  }),
  helper.accessor("createdAt", {
    id: "created",
    header: "Submitted",
    cell: (info) => (
      <span className="whitespace-nowrap text-ink-muted">{orderDate.format(info.getValue())}</span>
    ),
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableHiding: false,
    cell: (info) => <RowActions row={info.row.original} />,
  }),
]);

function BulkModerate({ ids, clear }: { ids: string[]; clear: () => void }) {
  const { pending, run } = useModerate();
  return (
    <>
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(ids, "APPROVED", clear)}>
        Approve
      </Button>
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(ids, "REJECTED", clear)}>
        Reject
      </Button>
    </>
  );
}

const statusOptions = (Object.keys(STATUS) as ReviewStatus[]).map((value) => ({
  value,
  label: STATUS[value].label,
}));
const ratingOptions = ["5", "4", "3", "2", "1"].map((value) => ({
  value,
  label: `${value} ${value === "1" ? "star" : "stars"}`,
}));

export function ReviewsTable({
  rows,
  state,
  filtered,
  savedViews,
}: {
  rows: ReviewRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
}) {
  return (
    <DataTable
      tableKey="reviews"
      label="Reviews"
      columns={columns}
      data={rows}
      state={state}
      getRowId={(row) => row.id}
      rowLabel={(row) => `review “${row.title}”`}
      sortable={["rating", "created"]}
      numeric={["rating"]}
      searchLabel="Search reviews, products or customers"
      filters={
        <>
          <SelectFilter param="status" label="Status" allLabel="All statuses" options={statusOptions} />
          <SelectFilter param="rating" label="Rating" allLabel="All ratings" options={ratingOptions} />
        </>
      }
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/reviews/export"
      bulkActions={(selected, clear) => <BulkModerate ids={selected} clear={clear} />}
      empty={{
        title: "No reviews yet",
        description: "Customers can review a piece once its order is delivered.",
      }}
    />
  );
}
