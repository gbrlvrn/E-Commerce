"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { Button } from "@/components/ui/button";
import { orderDate } from "@/features/account/format";
import type { SavedView } from "@/features/admin/table/views";
import { formatMoney } from "@/lib/money";

import { setDiscountsActive } from "../actions";
import type { DiscountRow } from "../queries";
import { DISCOUNT_STATUS_LABELS, DISCOUNT_STATUSES, discountValueLabel } from "../status";
import { DiscountStatusBadge } from "./discount-status-badge";

const helper = adminColumnHelper<DiscountRow>();

function runsLabel(row: DiscountRow): string {
  if (!row.startsAt && !row.endsAt) return "No end date";
  if (row.startsAt && row.endsAt)
    return `${orderDate.format(row.startsAt)} to ${orderDate.format(row.endsAt)}`;
  if (row.endsAt) return `Until ${orderDate.format(row.endsAt)}`;
  return `From ${orderDate.format(row.startsAt as Date)}`;
}

const columns = helper.columns([
  helper.accessor("code", {
    header: "Code",
    enableHiding: false,
    cell: (info) => (
      <div className="min-w-[10rem]">
        <Link
          href={`/admin/discounts/${info.row.original.id}`}
          className="rounded-xs font-mono font-medium underline-offset-4 hover:underline focus-visible:focus-ring"
        >
          {info.getValue()}
        </Link>
        <p className="text-xs text-ink-muted">{info.row.original.description}</p>
      </div>
    ),
  }),
  helper.accessor("status", {
    header: "Status",
    cell: (info) => <DiscountStatusBadge status={info.getValue()} />,
  }),
  helper.accessor("value", {
    header: "Discount",
    cell: (info) => {
      const row = info.row.original;
      return (
        <div className="whitespace-nowrap">
          <p>{discountValueLabel(row.type, row.value, formatMoney)}</p>
          <p className="text-xs text-ink-muted">
            {row.scope === "ALL" ? "Whole store" : (row.scopeName ?? "Removed")}
          </p>
        </div>
      );
    },
  }),
  helper.accessor("minSubtotalCents", {
    header: "Minimum spend",
    cell: (info) =>
      info.getValue() > 0 ? (
        <span className="font-mono tabular">{formatMoney(info.getValue())}</span>
      ) : (
        <span className="text-ink-muted">None</span>
      ),
  }),
  helper.accessor("usageCount", {
    id: "uses",
    header: "Uses",
    cell: (info) => {
      const row = info.row.original;
      return (
        <span className="font-mono whitespace-nowrap tabular">
          {row.usageCount}
          {row.usageLimit !== null ? ` / ${row.usageLimit}` : ""}
        </span>
      );
    },
  }),
  helper.accessor("discountedCents", {
    header: "Given away",
    cell: (info) => <span className="font-mono tabular">{formatMoney(info.getValue())}</span>,
  }),
  helper.accessor("endsAt", {
    header: "Runs",
    cell: (info) => <span className="whitespace-nowrap text-ink-muted">{runsLabel(info.row.original)}</span>,
  }),
  helper.accessor("createdAt", {
    id: "created",
    header: "Created",
    cell: (info) => (
      <span className="whitespace-nowrap text-ink-muted">{orderDate.format(info.getValue())}</span>
    ),
  }),
]);

function BulkActive({ ids, clear }: { ids: string[]; clear: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return ([true, false] as const).map((active) => (
    <Button
      key={String(active)}
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setDiscountsActive({ ids, active });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          const { changed } = result.data;
          toast.success(
            changed === 0
              ? `Nothing changed: the selected discounts were already ${active ? "on" : "off"}.`
              : `${changed} ${changed === 1 ? "discount" : "discounts"} switched ${active ? "on" : "off"}`,
          );
          clear();
          router.refresh();
        })
      }
    >
      {active ? "Switch on" : "Switch off"}
    </Button>
  ));
}

const statusOptions = DISCOUNT_STATUSES.map((value) => ({ value, label: DISCOUNT_STATUS_LABELS[value] }));

export function DiscountsTable({
  rows,
  state,
  filtered,
  savedViews,
}: {
  rows: DiscountRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
}) {
  return (
    <DataTable
      tableKey="discounts"
      label="Discounts"
      columns={columns}
      data={rows}
      state={state}
      getRowId={(row) => row.id}
      rowLabel={(row) => row.code}
      sortable={["code", "uses", "created"]}
      numeric={["minSubtotalCents", "uses", "discountedCents"]}
      searchLabel="Search code or description"
      filters={<SelectFilter param="status" label="Status" allLabel="All statuses" options={statusOptions} />}
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/discounts/export"
      bulkActions={(selected, clear) => <BulkActive ids={selected} clear={clear} />}
      empty={{
        title: "No discounts yet",
        description: "Create a code for a sale, a newsletter welcome or a wholesale customer.",
        action: (
          <Button asChild variant="primary">
            <Link href="/admin/discounts/new">
              <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
              New discount
            </Link>
          </Button>
        ),
      }}
    />
  );
}
