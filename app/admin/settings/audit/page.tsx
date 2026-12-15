import type { Metadata } from "next";
import { Suspense } from "react";

import { TableSkeleton } from "@/components/admin/data-table/table-skeleton";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { AuditTable } from "@/features/admin/audit-log/components/audit-table";
import { getAuditActors, listAuditLog, parseAuditQuery } from "@/features/admin/audit-log/queries";
import { requirePermission } from "@/features/admin/guard";
import { getSavedViews } from "@/features/admin/table/view-queries";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditPage({ searchParams }: PageProps<"/admin/settings/audit">) {
  return (
    <>
      <AdminPageHeader
        title="Audit log"
        description="Every change made in the admin: who, when, and the values before and after. Entries can’t be edited."
      />
      <Suspense fallback={<TableSkeleton />}>
        <Audit searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Audit({ searchParams }: { searchParams: PageProps<"/admin/settings/audit">["searchParams"] }) {
  const user = await requirePermission("audit:read");
  const query = parseAuditQuery(await searchParams);
  const [{ rows, total }, actors, savedViews] = await Promise.all([
    listAuditLog(query),
    getAuditActors(),
    getSavedViews(user.id, "audit"),
  ]);
  return (
    <AuditTable
      rows={rows}
      state={{ ...query, total }}
      filtered={query.q !== "" || query.entity !== undefined || query.actor !== undefined}
      savedViews={savedViews}
      actors={actors}
    />
  );
}
