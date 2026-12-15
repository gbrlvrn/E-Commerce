"use client";

import { History } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { adminColumnHelper } from "@/components/admin/data-table/columns";
import { DataTable, type TableState } from "@/components/admin/data-table/data-table";
import { SelectFilter } from "@/components/admin/data-table/select-filter";
import { ProductStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { SavedView } from "@/features/admin/table/views";

import { bulkAdjustStock } from "../actions";
import type { InventoryRow } from "../queries";
import { AdjustForm } from "./adjust-form";
import { StockCell, ThresholdCell } from "./inventory-cells";

const helper = adminColumnHelper<InventoryRow>();

function columnsFor(canAdjust: boolean) {
  return helper.columns([
    helper.accessor("productName", {
      id: "product",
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
            <div className="min-w-0">
              <Link
                href={`/admin/products/${row.productId}`}
                className="rounded-xs font-medium underline-offset-4 hover:underline focus-visible:focus-ring"
              >
                {row.productName}
              </Link>
              <p className="text-xs text-ink-muted">{row.title}</p>
            </div>
          </div>
        );
      },
    }),
    helper.accessor("sku", {
      header: "SKU",
      cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span>,
    }),
    helper.accessor("productStatus", {
      header: "Product status",
      cell: (info) => <ProductStatusBadge status={info.getValue()} />,
    }),
    helper.accessor("stock", {
      header: "Stock",
      enableHiding: false,
      cell: (info) => <StockCell row={info.row.original} canAdjust={canAdjust} />,
    }),
    helper.accessor("lowStockThreshold", {
      header: "Low-stock alert",
      cell: (info) => <ThresholdCell row={info.row.original} canAdjust={canAdjust} />,
    }),
  ]);
}

const stockOptions = [
  { value: "low", label: "Low or out of stock" },
  { value: "out", label: "Out of stock" },
] as const;

function BulkAdjust({ ids, clear }: { ids: string[]; clear: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const count = `${ids.length} ${ids.length === 1 ? "variant" : "variants"}`;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          Adjust stock
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust stock for {count}</DialogTitle>
          <DialogDescription>
            The same change applies to each one. If any would go below zero, nothing changes.
          </DialogDescription>
        </DialogHeader>
        <AdjustForm
          submitLabel={`Adjust ${count}`}
          onSubmit={(adjustment) => bulkAdjustStock({ variantIds: ids, adjustment })}
          onDone={() => {
            setOpen(false);
            toast.success(`Stock adjusted for ${count}`);
            clear();
            router.refresh();
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function InventoryTable({
  rows,
  state,
  filtered,
  savedViews,
  canAdjust,
}: {
  rows: InventoryRow[];
  state: TableState;
  filtered: boolean;
  savedViews: SavedView[];
  canAdjust: boolean;
}) {
  return (
    <DataTable
      tableKey="inventory"
      label="Inventory"
      columns={columnsFor(canAdjust)}
      data={rows}
      state={state}
      getRowId={(row) => row.id}
      rowLabel={(row) => `${row.productName}, ${row.title}`}
      sortable={["product", "sku", "stock"]}
      numeric={["stock", "lowStockThreshold"]}
      searchLabel="Search product, variant or SKU"
      filters={
        <SelectFilter param="stock" label="Stock level" allLabel="All stock levels" options={stockOptions} />
      }
      filtered={filtered}
      savedViews={savedViews}
      exportHref="/admin/inventory/export"
      bulkActions={canAdjust ? (selected, clear) => <BulkAdjust ids={selected} clear={clear} /> : undefined}
      empty={{
        title: "No variants yet",
        description: "Variants appear here once products have them.",
        action: (
          <Button asChild variant="secondary">
            <Link href="/admin/inventory/history">
              <History aria-hidden="true" size={16} strokeWidth={1.5} />
              Stock history
            </Link>
          </Button>
        ),
      }}
    />
  );
}
