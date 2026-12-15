"use client";

import Link from "next/link";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { orderDateTime } from "@/features/account/format";
import type { SavedView } from "@/features/admin/table/views";
import { REASON_LABELS } from "@/lib/validations/inventory";
import { cn } from "@/lib/utils";

import type { LedgerRow } from "../queries";

const helper = adminColumnHelper<LedgerRow>();

const columns = helper.columns([
  helper.accessor("createdAt", {
    id: "date",
    header: "When",
    cell: (info) => (
      <span className="whitespace-nowrap text-ink-muted">{orderDateTime.format(info.getValue())}</span>
    ),
  }),
  helper.accessor("productName", {
    header: "Variant",
    enableHiding: false,
    cell: (info) => {
      const row = info.row.original;
      return (
        <div className="min-w-[10rem]">
          <Link
            href={`/admin/products/${row.productId}`}
            className="rounded-xs underline-offset-4 hover:underline focus-visible:focus-ring"
          >
            {row.productName}
          </Link>
          <p className="text-xs text-ink-muted">
            {row.title} · <span className="font-mono">{row.sku}</span>
          </p>
        </div>
      );
    },
  }),
  helper.accessor("delta", {
    id: "change",
    header: "Change",
    cell: (info) => {
      const delta = info.getValue();
      return (
        <span className={cn("font-mono tabular", delta > 0 ? "text-success" : "text-danger")}>
          {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
        </span>
      );
    },
  }),
  helper.accessor("stockAfter", {
    header: "Stock after",
    cell: (info) => <span className="font-mono tabular">{info.getValue()}</span>,
  }),
  helper.accessor("reason", { header: "Reason", cell: (info) => REASON_LABELS[info.getValue()] }),
  helper.accessor("actorName", {
    header: "By",
    cell: (info) => info.getValue() ?? <span className="text-ink-muted">System</span>,
  }),
  helper.accessor("note", {
    header: "Note",
    cell: (info) => {
      const { note, orderNumber } = info.row.original;
      return (
        <span className="text-ink-muted">
          {orderNumber ? (
            <Link
              href={`/admin/orders/${orderNumber}`}
              className="rounded-xs font-mono underline-offset-4 hover:underline focus-visible:focus-ring"
            >
              {orderNumber}
            </Link>
          ) : null}
          {orderNumber && note ? " · " : null}
          {note}
        </span>
      );
    },
  }),
]);

const reasonOptions = (Object.keys(REASON_LABELS) as (keyof typeof REASON_LABELS)[]).map((value) => ({
  value,
  label: REASON_LABELS[value],
}));

export function LedgerTable({
  rows,
  state,
  filtered,
  savedViews,
}: {
  rows: LedgerRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
}) {
  return (
    <DataTable
      tableKey="ledger"
      label="Stock history"
      columns={columns}
      data={rows}
      state={state}
      getRowId={(row) => row.id}
      rowLabel={(row) => `${row.sku} change`}
      sortable={["date", "change"]}
      numeric={["change", "stockAfter"]}
      searchLabel="Search product or SKU"
      filters={<SelectFilter param="reason" label="Reason" allLabel="All reasons" options={reasonOptions} />}
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/inventory/history/export"
      empty={{
        title: "No stock changes yet",
        description: "Every order, restock and correction is recorded here.",
      }}
    />
  );
}
