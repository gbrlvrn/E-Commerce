"use client";

import Link from "next/link";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { OrderStatusBadge } from "@/components/ui/badge";
import { orderDateTime } from "@/features/account/format";
import type { SavedView } from "@/features/admin/table/views";
import { formatMoney } from "@/lib/money";

import type { OrderRow } from "../queries";

const helper = adminColumnHelper<OrderRow>();

const columns = helper.columns([
  helper.accessor("number", {
    header: "Order",
    enableHiding: false,
    cell: (info) => (
      <Link
        href={`/admin/orders/${info.getValue()}`}
        className="rounded-xs font-mono underline-offset-4 hover:underline focus-visible:focus-ring"
      >
        {info.getValue()}
      </Link>
    ),
  }),
  helper.accessor("placedAt", {
    id: "placed",
    header: "Placed",
    cell: (info) => <span className="text-ink-muted">{orderDateTime.format(info.getValue())}</span>,
  }),
  helper.accessor("customerName", { header: "Customer" }),
  helper.accessor("email", {
    header: "Email",
    cell: (info) => <span className="text-ink-muted">{info.getValue()}</span>,
  }),
  helper.accessor("status", {
    header: "Status",
    cell: (info) => <OrderStatusBadge status={info.getValue()} />,
  }),
  helper.accessor("items", { header: "Items" }),
  helper.accessor("totalCents", {
    id: "total",
    header: "Total",
    cell: (info) => formatMoney(info.getValue()),
  }),
]);

const statusOptions = [
  { value: "open", label: "Needs action" },
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
  { value: "FULFILLED", label: "Fulfilled" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUNDED", label: "Refunded" },
] as const;

export function OrdersTable({
  rows,
  state,
  filtered,
  savedViews,
}: {
  rows: OrderRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
}) {
  return (
    <DataTable
      tableKey="orders"
      label="Orders"
      columns={columns}
      data={rows}
      state={state}
      getRowId={(row) => row.number}
      rowLabel={(row) => `order ${row.number}`}
      sortable={["placed", "total", "number"]}
      numeric={["items", "total"]}
      searchLabel="Search order, name or email"
      filters={<SelectFilter param="status" label="Status" allLabel="All statuses" options={statusOptions} />}
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/orders/export"
      empty={{
        title: "No orders yet",
        description: "Orders appear here the moment a customer completes checkout.",
      }}
    />
  );
}
