import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { CustomersTable } from "@/features/admin/customers/components/customers-table";
import { getTagOptions, listCustomers, parseCustomerQuery } from "@/features/admin/customers/queries";
import { requirePermission } from "@/features/admin/guard";
import { getSavedViews } from "@/features/admin/table/view-queries";
import { can } from "@/lib/auth/permissions";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <AdminPageHeader
        title="Customers"
        description="Everyone with an account, highest lifetime value first."
      />
      <Suspense fallback={<TableSkeleton />}>
        <Customers searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Customers({ searchParams }: { searchParams: PageProps<"/admin/customers">["searchParams"] }) {
  const user = await requirePermission("customers:read");
  const query = parseCustomerQuery(await searchParams);
  await io();
  const [{ rows, total, rules }, savedViews, tagOptions] = await Promise.all([
    listCustomers(query, new Date()),
    getSavedViews(user.id, "customers"),
    getTagOptions(),
  ]);
  return (
    <>
      <p className="mb-4 text-sm text-ink-muted">
        VIP means a lifetime value over {formatMoney(rules.vipLifetimeValueCents)}. At risk means no order in{" "}
        {rules.atRiskDays} days. New means joined in the last 30 days.
      </p>
      <CustomersTable
        rows={rows}
        state={{ ...query, total }}
        filtered={query.q !== "" || query.segment !== undefined || query.tag !== undefined}
        savedViews={savedViews}
        tagOptions={tagOptions}
        canWrite={can(user.role, "customers:write")}
      />
    </>
  );
}
