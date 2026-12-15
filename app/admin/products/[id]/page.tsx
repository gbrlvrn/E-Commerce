import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { ProductStatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { orderDateTime } from "@/features/account/format";
import { requirePermission } from "@/features/admin/guard";
import { ProductForm } from "@/features/admin/products/components/product-form";
import { toFormValues } from "@/features/admin/products/form-values";
import { getCollectionOptions, getProductForEdit } from "@/features/admin/products/queries";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" aria-label="Loading the product" className="flex flex-col gap-6">
          <Skeleton className="h-12 w-2xs" />
          <Skeleton className="h-[720px] w-full" />
        </div>
      }
    >
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({ params }: { params: PageProps<"/admin/products/[id]">["params"] }) {
  await requirePermission("products:write");
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const [data, collections] = await Promise.all([getProductForEdit(id.data), getCollectionOptions()]);
  if (!data) notFound();
  const { product } = data;
  return (
    <>
      <AdminPageHeader
        title={product.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <ProductStatusBadge status={product.status} />
            Last saved {orderDateTime.format(product.updatedAt)}
          </span>
        }
      />
      {/* Keyed on the save time: after a save the form remounts with exactly what was stored. */}
      <ProductForm
        key={product.updatedAt.toISOString()}
        productId={product.id}
        initial={toFormValues(data)}
        collections={collections}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
      />
    </>
  );
}
