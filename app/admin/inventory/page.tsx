import { History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/features/admin/guard";
import { InventoryTable } from "@/features/admin/inventory/components/inventory-table";
import { listInventory, parseInventoryQuery } from "@/features/admin/inventory/queries";
import { getSavedViews } from "@/features/admin/table/view-queries";
import { can } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Inventory" };

export default function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  return (
    <>
      <AdminPageHeader
        title="Inventory"
        description="Stock for every variant, lowest first. Every change is recorded with a reason."
        actions={
          <Button asChild variant="secondary">
            <Link href="/admin/inventory/history">
              <History aria-hidden="true" size={16} strokeWidth={1.5} />
              Stock history
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <Inventory searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Inventory({ searchParams }: { searchParams: PageProps<"/admin/inventory">["searchParams"] }) {
  const user = await requirePermission("products:read");
  const query = parseInventoryQuery(await searchParams);
  const [{ rows, total }, savedViews] = await Promise.all([
    listInventory(query),
    getSavedViews(user.id, "inventory"),
  ]);
  return (
    <InventoryTable
      rows={rows}
      state={{ ...query, total }}
      filtered={query.q !== "" || query.stock !== undefined}
      savedViews={savedViews}
      canAdjust={can(user.role, "inventory:adjust")}
    />
  );
}
