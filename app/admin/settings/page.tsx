import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/features/admin/guard";
import { StoreSettingsForm } from "@/features/admin/settings/components/store-settings-form";
import { getStoreSettings } from "@/features/admin/settings/queries";

export const metadata: Metadata = { title: "Store settings" };

const pesos = (cents: number) => (cents / 100).toFixed(2);

export default function StoreSettingsPage() {
  return (
    <>
      <AdminPageHeader
        title="Store settings"
        description="Shipping, customer segments and where messages go."
      />
      <Suspense fallback={<Skeleton className="h-[28rem]" />}>
        <StoreSettings />
      </Suspense>
    </>
  );
}

async function StoreSettings() {
  await requirePermission("settings:manage");
  const settings = await getStoreSettings();
  return (
    <StoreSettingsForm
      key={settings.updatedAt.toISOString()}
      initial={{
        supportEmail: settings.supportEmail,
        flatShipping: pesos(settings.flatShippingCents),
        freeShippingThreshold: pesos(settings.freeShippingThresholdCents),
        vipLifetimeValue: pesos(settings.vipLifetimeValueCents),
        atRiskDays: String(settings.atRiskDays),
      }}
    />
  );
}
