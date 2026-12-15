"use client";

import { AlertTriangle, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { ProductStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { orderDate } from "@/features/account/format";
import type { SavedView } from "@/features/admin/table/views";
import { formatMoney } from "@/lib/money";
import type { ProductStatusValue } from "@/lib/validations/product";

import { setProductsStatus } from "../actions";
import type { ProductRow } from "../queries";

const helper = adminColumnHelper<ProductRow>();

const columns = helper.columns([
  helper.accessor("name", {
    header: "Product",
    enableHiding: false,
    cell: (info) => {
      const row = info.row.original;
      return (
        <div className="flex min-w-[12rem] items-center gap-3">
          <div className="relative size-[40px] shrink-0 overflow-hidden rounded-xs bg-surface-muted">
            {row.imageUrl ? (
              <Image src={row.imageUrl} alt="" fill sizes="40px" className="object-cover" />
            ) : null}
          </div>
          <Link
            href={`/admin/products/${row.id}`}
            className="rounded-xs font-medium underline-offset-4 hover:underline focus-visible:focus-ring"
          >
            {row.name}
          </Link>
        </div>
      );
    },
  }),
  helper.accessor("status", {
    header: "Status",
    cell: (info) => <ProductStatusBadge status={info.getValue()} />,
  }),
  helper.accessor("variants", { header: "Variants" }),
  helper.accessor("minPriceCents", {
    id: "price",
    header: "Price",
    cell: (info) => {
      const { minPriceCents, maxPriceCents } = info.row.original;
      return minPriceCents === maxPriceCents
        ? formatMoney(minPriceCents)
        : `${formatMoney(minPriceCents)}–${formatMoney(maxPriceCents)}`;
    },
  }),
  helper.accessor("stock", {
    header: "Stock",
    cell: (info) => {
      const { stock, lowStock } = info.row.original;
      return (
        <span className="inline-flex items-center gap-1">
          {stock}
          {lowStock > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs text-warning">
              <AlertTriangle aria-hidden="true" size={12} strokeWidth={1.5} />
              {lowStock} low
            </span>
          ) : null}
        </span>
      );
    },
  }),
  helper.accessor("updatedAt", {
    id: "updated",
    header: "Updated",
    cell: (info) => <span className="text-ink-muted">{orderDate.format(info.getValue())}</span>,
  }),
]);

const statusOptions = [
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

const bulkLabels: Record<ProductStatusValue, { action: string; done: string }> = {
  PUBLISHED: { action: "Publish", done: "published" },
  DRAFT: { action: "Move to draft", done: "moved to draft" },
  ARCHIVED: { action: "Archive", done: "archived" },
};

const PRODUCT_BULK = ["PUBLISHED", "DRAFT", "ARCHIVED"] as const;

function BulkStatus({ ids, clear }: { ids: string[]; clear: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return PRODUCT_BULK.map((status) => (
    <Button
      key={status}
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setProductsStatus({ ids, status });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          const { changed } = result.data;
          toast.success(
            changed === 0
              ? "Nothing changed: the selected products were already in that state."
              : `${changed} ${changed === 1 ? "product" : "products"} ${bulkLabels[status].done}`,
          );
          clear();
          router.refresh();
        })
      }
    >
      {bulkLabels[status].action}
    </Button>
  ));
}

export function ProductsTable({
  rows,
  state,
  filtered,
  savedViews,
  canWrite,
}: {
  rows: ProductRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
  canWrite: boolean;
}) {
  return (
    <DataTable
      tableKey="products"
      label="Products"
      columns={columns}
      data={rows}
      state={state}
      getRowId={(row) => row.id}
      rowLabel={(row) => row.name}
      sortable={["name", "price", "stock", "updated"]}
      numeric={["variants", "price", "stock"]}
      searchLabel="Search name, slug or SKU"
      filters={<SelectFilter param="status" label="Status" allLabel="All statuses" options={statusOptions} />}
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/products/export"
      bulkActions={canWrite ? (selected, clear) => <BulkStatus ids={selected} clear={clear} /> : undefined}
      empty={{
        title: "No products yet",
        description: "Add your first product to start selling.",
        action: canWrite ? (
          <Button asChild variant="primary">
            <Link href="/admin/products/new">
              <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
              Add product
            </Link>
          </Button>
        ) : undefined,
      }}
    />
  );
}
