import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/features/admin/guard";
import { ProductsTable } from "@/features/admin/products/components/products-table";
import { listProducts, parseProductQuery } from "@/features/admin/products/queries";
import { getSavedViews } from "@/features/admin/table/view-queries";
import { can } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Products" };

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <AdminPageHeader
        title="Products"
        description="The catalog: drafts, published products and the archive."
        actions={
          <Button asChild variant="primary">
            <Link href="/admin/products/new">
              <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
              Add product
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <Products searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const user = await requirePermission("products:read");
  const query = parseProductQuery(await searchParams);
  const [{ rows, total }, savedViews] = await Promise.all([
    listProducts(query),
    getSavedViews(user.id, "products"),
  ]);
  return (
    <ProductsTable
      rows={rows}
      state={{ ...query, total }}
      filtered={query.q !== "" || query.status !== undefined}
      savedViews={savedViews}
      canWrite={can(user.role, "products:write")}
    />
  );
}
