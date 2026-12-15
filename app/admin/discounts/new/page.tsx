import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DiscountForm } from "@/features/admin/discounts/components/discount-form";
import { emptyDiscount } from "@/features/admin/discounts/form-values";
import { getScopeOptions } from "@/features/admin/discounts/queries";
import { requirePermission } from "@/features/admin/guard";

export const metadata: Metadata = { title: "New discount" };

export default function NewDiscountPage() {
  return (
    <>
      <AdminPageHeader title="New discount" description="Customers enter the code at checkout." />
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <NewDiscount />
      </Suspense>
    </>
  );
}

async function NewDiscount() {
  await requirePermission("discounts:write");
  const options = await getScopeOptions();
  return <DiscountForm initial={emptyDiscount} usageCount={0} options={options} />;
}
