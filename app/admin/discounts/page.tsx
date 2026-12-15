import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Button } from "@/components/ui/button";
import { DiscountsTable } from "@/features/admin/discounts/components/discounts-table";
import { listDiscounts, parseDiscountQuery } from "@/features/admin/discounts/queries";
import { requirePermission } from "@/features/admin/guard";
import { getSavedViews } from "@/features/admin/table/view-queries";

export const metadata: Metadata = { title: "Discounts" };

export default function DiscountsPage({ searchParams }: PageProps<"/admin/discounts">) {
  return (
    <>
      <AdminPageHeader
        title="Discounts"
        description="Codes customers enter at checkout. Each is checked again when the order is paid."
        actions={
          <Button asChild variant="primary">
            <Link href="/admin/discounts/new">
              <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
              New discount
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <Discounts searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Discounts({ searchParams }: { searchParams: PageProps<"/admin/discounts">["searchParams"] }) {
  const user = await requirePermission("discounts:write");
  const query = parseDiscountQuery(await searchParams);
  await io();
  const [{ rows, total }, savedViews] = await Promise.all([
    listDiscounts(query, new Date()),
    getSavedViews(user.id, "discounts"),
  ]);
  return (
    <DiscountsTable
      rows={rows}
      state={{ ...query, total }}
      filtered={query.q !== "" || query.status !== undefined}
      savedViews={savedViews}
    />
  );
}
