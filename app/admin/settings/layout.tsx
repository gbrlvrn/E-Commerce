import { Suspense } from "react";

import { SettingsTabs, SettingsTabsFallback } from "@/features/admin/settings/components/settings-tabs";

/** Every settings page is admin-only; each page checks its own permission on the server. */
export default function SettingsLayout({ children }: LayoutProps<"/admin/settings">) {
  return (
    <>
      <Suspense fallback={<SettingsTabsFallback />}>
        <SettingsTabs />
      </Suspense>
      {children}
    </>
  );
}
