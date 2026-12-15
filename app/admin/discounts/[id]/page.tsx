import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { orderDateTime } from "@/features/account/format";
import { DeleteDiscount } from "@/features/admin/discounts/components/delete-discount";
import { DiscountForm } from "@/features/admin/discounts/components/discount-form";
import { DiscountStatusBadge } from "@/features/admin/discounts/components/discount-status-badge";
import { toDiscountFormValues } from "@/features/admin/discounts/form-values";
import {
  type DiscountForEdit,
  getDiscountForEdit,
  getScopeOptions,
} from "@/features/admin/discounts/queries";
import { discountStatus } from "@/features/admin/discounts/status";
import { requirePermission } from "@/features/admin/guard";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Edit discount" };

export default function EditDiscountPage({ params }: PageProps<"/admin/discounts/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem]" />}>
      <EditDiscount params={params} />
    </Suspense>
  );
}

async function EditDiscount({ params }: { params: PageProps<"/admin/discounts/[id]">["params"] }) {
  await requirePermission("discounts:write");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [data, options] = await Promise.all([getDiscountForEdit(id), getScopeOptions()]);
  if (!data) notFound();
  await io();
  const status = discountStatus(data.discount, new Date());

  return (
    <>
      <AdminPageHeader
        title={data.discount.code}
        description={data.discount.description}
        actions={<DiscountStatusBadge status={status} />}
      />
      <DiscountForm
        key={data.discount.updatedAt.toISOString()}
        discountId={data.discount.id}
        initial={toDiscountFormValues(data)}
        usageCount={data.discount.usageCount}
        options={options}
      />
      <Redemptions data={data} />
      {data.discount.usageCount === 0 ? (
        <AdminCard title="Delete" className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-ink-muted">
              Unused codes can be deleted. Used ones can only be switched off.
            </p>
            <DeleteDiscount id={data.discount.id} code={data.discount.code} />
          </div>
        </AdminCard>
      ) : null}
    </>
  );
}

function Redemptions({ data }: { data: DiscountForEdit }) {
  const { redemptions, totals } = data;
  return (
    <AdminCard title="Orders that used it" className="mt-6">
      {redemptions.length === 0 ? (
        <p className="text-sm text-ink-muted">Not used yet.</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-ink-muted">
            Used on {totals.uses} {totals.uses === 1 ? "order" : "orders"},{" "}
            {formatMoney(totals.discountedCents)} off in total
            {totals.uses > redemptions.length ? `. Showing the latest ${redemptions.length}.` : "."}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-sm">
              <thead className="text-left text-xs text-ink-muted">
                <tr>
                  <th scope="col" className="pb-2 font-medium">
                    Order
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Customer
                  </th>
                  <th scope="col" className="pb-2 text-right font-medium">
                    Discount
                  </th>
                  <th scope="col" className="pb-2 pl-4 text-right font-medium">
                    When
                  </th>
                </tr>
              </thead>
              <tbody>
                {redemptions.map((redemption) => (
                  <tr key={redemption.id} className="border-t border-border">
                    <td className="py-2">
                      <Link
                        href={`/admin/orders/${redemption.orderNumber}`}
                        className="rounded-xs font-mono underline-offset-4 hover:underline focus-visible:focus-ring"
                      >
                        {redemption.orderNumber}
                      </Link>
                    </td>
                    <td className="py-2 break-all">{redemption.email}</td>
                    <td className="py-2 text-right font-mono tabular">
                      {formatMoney(redemption.amountCents)}
                    </td>
                    <td className="py-2 pl-4 text-right whitespace-nowrap text-ink-muted">
                      {orderDateTime.format(redemption.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminCard>
  );
}
