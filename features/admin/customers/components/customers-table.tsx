"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { orderDate } from "@/features/account/format";
import type { SavedView } from "@/features/admin/table/views";
import { formatMoney } from "@/lib/money";

import { addCustomerTag, removeCustomerTag } from "../actions";
import type { CustomerRow } from "../queries";
import { SEGMENT_LABELS, SEGMENTS } from "../segments";
import { CustomerBadges } from "./customer-badges";
import { TagForm } from "./tag-form";

const helper = adminColumnHelper<CustomerRow>();
const dateOrDash = (value: Date | null) =>
  value ? orderDate.format(value) : <span className="text-ink-muted">Never</span>;

const columns = helper.columns([
  helper.accessor("name", {
    header: "Customer",
    enableHiding: false,
    cell: (info) => (
      <div className="min-w-[12rem]">
        <Link
          href={`/admin/customers/${info.row.original.id}`}
          className="rounded-xs font-medium underline-offset-4 hover:underline focus-visible:focus-ring"
        >
          {info.getValue()}
        </Link>
        <p className="text-xs text-ink-muted">{info.row.original.email}</p>
      </div>
    ),
  }),
  helper.accessor("tags", {
    header: "Segments and tags",
    cell: (info) => <CustomerBadges segments={info.row.original.segments} tags={info.getValue()} />,
  }),
  helper.accessor("orderCount", {
    id: "orders",
    header: "Orders",
    cell: (info) => <span className="font-mono tabular">{info.getValue()}</span>,
  }),
  helper.accessor("lifetimeValueCents", {
    id: "ltv",
    header: "Lifetime value",
    cell: (info) => <span className="font-mono tabular">{formatMoney(info.getValue())}</span>,
  }),
  helper.accessor("averageOrderCents", {
    header: "Avg. order",
    cell: (info) =>
      info.row.original.orderCount > 0 ? (
        <span className="font-mono tabular">{formatMoney(info.getValue())}</span>
      ) : (
        <span className="text-ink-muted">None</span>
      ),
  }),
  helper.accessor("lastOrderAt", {
    id: "lastOrder",
    header: "Last order",
    cell: (info) => <span className="whitespace-nowrap">{dateOrDash(info.getValue())}</span>,
  }),
  helper.accessor("lastSeenAt", {
    id: "lastSeen",
    header: "Last seen",
    cell: (info) => <span className="whitespace-nowrap">{dateOrDash(info.getValue())}</span>,
  }),
  helper.accessor("createdAt", {
    id: "joined",
    header: "Joined",
    cell: (info) => (
      <span className="whitespace-nowrap text-ink-muted">{orderDate.format(info.getValue())}</span>
    ),
  }),
]);

const segmentOptions = SEGMENTS.map((value) => ({ value, label: SEGMENT_LABELS[value] }));

function BulkTag({
  ids,
  clear,
  mode,
  tagOptions,
}: {
  ids: string[];
  clear: () => void;
  mode: "add" | "remove";
  tagOptions: string[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const count = `${ids.length} ${ids.length === 1 ? "customer" : "customers"}`;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          {mode === "add" ? "Add tag" : "Remove tag"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "add" ? "Add a tag to" : "Remove a tag from"} {count}
          </DialogTitle>
          <DialogDescription>
            {mode === "add"
              ? "Customers who already have it are skipped."
              : "Customers without the tag are left as they are."}
          </DialogDescription>
        </DialogHeader>
        <TagForm
          options={tagOptions}
          submitLabel={mode === "add" ? "Add tag" : "Remove tag"}
          onSubmit={(tag) =>
            mode === "add"
              ? addCustomerTag({ customerIds: ids, tag })
              : removeCustomerTag({ customerIds: ids, tag })
          }
          onDone={(tag) => {
            setOpen(false);
            toast.success(mode === "add" ? `Tagged ${count} ${tag}` : `Removed ${tag} from ${count}`);
            clear();
            router.refresh();
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function CustomersTable({
  rows,
  state,
  filtered,
  savedViews,
  tagOptions,
  canWrite,
}: {
  rows: CustomerRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
  tagOptions: string[];
  canWrite: boolean;
}) {
  return (
    <DataTable
      tableKey="customers"
      label="Customers"
      columns={columns}
      data={rows}
      state={state}
      getRowId={(row) => row.id}
      rowLabel={(row) => row.name}
      sortable={["name", "orders", "ltv", "lastOrder", "lastSeen", "joined"]}
      numeric={["orders", "ltv", "averageOrderCents"]}
      searchLabel="Search name or email"
      filters={
        <>
          <SelectFilter param="segment" label="Segment" allLabel="All segments" options={segmentOptions} />
          <SelectFilter
            param="tag"
            label="Tag"
            allLabel="All tags"
            options={tagOptions.map((tag) => ({ value: tag, label: tag }))}
          />
        </>
      }
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/customers/export"
      bulkActions={
        canWrite
          ? (selected, clear) => (
              <>
                <BulkTag ids={selected} clear={clear} mode="add" tagOptions={tagOptions} />
                <BulkTag ids={selected} clear={clear} mode="remove" tagOptions={tagOptions} />
              </>
            )
          : undefined
      }
      empty={{
        title: "No customers yet",
        description: "Customers appear here once they create an account.",
      }}
    />
  );
}
