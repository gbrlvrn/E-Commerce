import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/features/admin/guard";
import { ProductForm } from "@/features/admin/products/components/product-form";
import { emptyProduct } from "@/features/admin/products/form-values";
import { getCollectionOptions } from "@/features/admin/products/queries";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <AdminPageHeader title="New product" description="Saved as a draft until you publish it." />
      <Suspense fallback={<Skeleton className="h-[720px] w-full" />}>
        <NewProduct />
      </Suspense>
    </>
  );
}

async function NewProduct() {
  await requirePermission("products:write");
  const collections = await getCollectionOptions();
  return <ProductForm initial={emptyProduct} collections={collections} siteUrl={env.NEXT_PUBLIC_SITE_URL} />;
}
