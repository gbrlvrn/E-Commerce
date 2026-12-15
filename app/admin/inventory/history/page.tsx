import type { Metadata } from "next";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { requirePermission } from "@/features/admin/guard";
import { LedgerTable } from "@/features/admin/inventory/components/ledger-table";
import { listLedger, parseLedgerQuery } from "@/features/admin/inventory/queries";
import { getSavedViews } from "@/features/admin/table/view-queries";

export const metadata: Metadata = { title: "Stock history" };

export default function StockHistoryPage({ searchParams }: PageProps<"/admin/inventory/history">) {
  return (
    <>
      <AdminPageHeader
        title="Stock history"
        description="The ledger of every stock change: orders, cancellations, restocks and corrections."
      />
      <Suspense fallback={<TableSkeleton />}>
        <Ledger searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Ledger({
  searchParams,
}: {
  searchParams: PageProps<"/admin/inventory/history">["searchParams"];
}) {
  const user = await requirePermission("products:read");
  const query = parseLedgerQuery(await searchParams);
  const [{ rows, total }, savedViews] = await Promise.all([
    listLedger(query),
    getSavedViews(user.id, "ledger"),
  ]);
  return (
    <LedgerTable
      rows={rows}
      state={{ ...query, total }}
      filtered={query.q !== "" || query.reason !== undefined}
      savedViews={savedViews}
    />
  );
}
