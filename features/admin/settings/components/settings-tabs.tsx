"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export const SETTINGS_TABS = [
  { href: "/admin/settings", label: "Store" },
  { href: "/admin/settings/team", label: "Team" },
  { href: "/admin/settings/audit", label: "Audit log" },
] as const;

function TabLinks({ current }: { current: string | null }) {
  return (
    <nav aria-label="Settings" className="mb-8 overflow-x-auto overflow-y-hidden border-b border-border">
      <ul className="flex gap-6">
        {SETTINGS_TABS.map((tab) => {
          const active = current === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex min-h-touch items-center border-b-2 text-sm whitespace-nowrap focus-visible:focus-ring",
                  active
                    ? "border-ink font-medium text-ink"
                    : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SettingsTabs() {
  const pathname = usePathname();
  return <TabLinks current={pathname} />;
}

/** Same links with none marked, while the pathname streams in. */
export function SettingsTabsFallback() {
  return <TabLinks current={null} />;
}
