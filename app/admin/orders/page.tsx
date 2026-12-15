import type { Metadata } from "next";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { OrdersTable } from "@/features/admin/orders/components/orders-table";
import { listOrders, parseOrderQuery } from "@/features/admin/orders/queries";
import { requirePermission } from "@/features/admin/guard";
import { getSavedViews } from "@/features/admin/table/view-queries";

export const metadata: Metadata = { title: "Orders" };

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <AdminPageHeader
        title="Orders"
        description="Every order, newest first. Open one to pack, ship or refund it."
      />
      <Suspense fallback={<TableSkeleton />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const user = await requirePermission("orders:read");
  const query = parseOrderQuery(await searchParams);
  const [{ rows, total }, savedViews] = await Promise.all([
    listOrders(query),
    getSavedViews(user.id, "orders"),
  ]);
  return (
    <OrdersTable
      rows={rows}
      state={{ ...query, total }}
      filtered={query.q !== "" || query.status !== undefined}
      savedViews={savedViews}
    />
  );
}
