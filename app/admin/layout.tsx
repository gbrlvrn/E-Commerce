import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { CommandPalette } from "@/components/admin/command-palette";
import { AdminRoleProvider } from "@/components/layout/admin/admin-role";
import { AdminSidebar } from "@/components/layout/admin/admin-sidebar";
import { AdminTopbar } from "@/components/layout/admin/admin-topbar";
import { DemoBanner } from "@/components/layout/admin/demo-banner";
import { UserMenu } from "@/components/layout/admin/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { can } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Nord & Clay" },
  robots: { index: false, follow: false },
};

/**
 * Admin shell. The shell and each page's static frame prerender, so moving
 * between admin pages is instant; everything tied to the user streams in.
 *
 * Protection, in layers:
 * 1. proxy.ts: no session cookie → /login; a signed session cache that says
 *    "not staff" → the 403 page, before anything renders.
 * 2. StaffOnly (below): the authoritative session check on every request.
 * 3. Every admin data function and Server Action calls authorize() itself,
 *    so admin data never reaches a customer even if 1 and 2 were bypassed.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  const rolePromise = getCurrentUser().then((user) => user?.role ?? null);

  return (
    <AdminRoleProvider rolePromise={rolePromise}>
      <Suspense fallback={null}>
        <StaffOnly />
      </Suspense>
      <div className="flex min-h-dvh bg-bg">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar
            actions={
              <>
                <CommandPalette />
                <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
                  <AdminUserMenu />
                </Suspense>
              </>
            }
          />
          <Suspense fallback={null}>
            <DemoBanner />
          </Suspense>
          <main id="main" tabIndex={-1} className="flex-1 px-4 py-8 outline-none md:px-8 print:p-0">
            {children}
          </main>
        </div>
      </div>
    </AdminRoleProvider>
  );
}

async function StaffOnly() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fadmin");
  if (!can(user.role, "admin:access")) redirect("/forbidden");
  return null;
}

async function AdminUserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return <UserMenu name={user.name} email={user.email} role={user.role} />;
}
