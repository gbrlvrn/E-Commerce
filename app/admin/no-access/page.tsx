import type { Metadata } from "next";
import Link from "next/link";

import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Admins only" };

/** Where staff land when they open a page only admins can use (refunds, settings, team, audit log). */
export default function NoAccessPage() {
  return (
    <>
      <AdminPageHeader
        title="Admins only"
        description="Store settings, the team, the audit log and refunds are managed by admins. Ask an admin if you need a change made."
      />
      <Button asChild variant="secondary">
        <Link href="/admin">Back to the dashboard</Link>
      </Button>
    </>
  );
}
