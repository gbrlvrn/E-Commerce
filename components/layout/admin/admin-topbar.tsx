"use client";

import { ChevronRight, ExternalLink, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, Suspense, useState, type ReactNode } from "react";

import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { adminBreadcrumbs } from "./admin-nav";
import { AdminNavList } from "./admin-sidebar";

function MobileAdminNav() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex size-touch press items-center justify-center rounded-md text-ink hover:bg-surface-muted focus-visible:focus-ring lg:hidden">
        <Menu aria-hidden="true" size={20} strokeWidth={1.5} />
        <span className="sr-only">Open admin menu</span>
      </SheetTrigger>
      <SheetContent side="left" title="Nord & Clay admin">
        <nav aria-label="Admin sections" className="p-3">
          <AdminNavList onNavigate={() => setOpen(false)} />
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const crumbs = adminBreadcrumbs(pathname);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1 text-sm">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.href}>
              {index > 0 ? (
                <li aria-hidden="true" className="text-ink-subtle">
                  <ChevronRight size={16} strokeWidth={1.5} />
                </li>
              ) : null}
              <li className={cn("truncate", index < crumbs.length - 2 && "hidden sm:block")}>
                {last ? (
                  <span aria-current="page" className="font-medium text-ink">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="rounded-xs text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:focus-ring"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Admin top bar. `actions` holds the ⌘K palette trigger
 * and the signed-in user menu.
 */
export function AdminTopbar({ actions }: { actions?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-header items-center gap-2 border-b border-border bg-bg px-4 md:px-8 print:hidden">
      <MobileAdminNav />
      {/* The pathname is request data on dynamic routes (/admin/orders/[id]): stream it in. */}
      <Suspense fallback={<nav aria-label="Breadcrumb" className="min-w-0 flex-1" />}>
        <Breadcrumbs />
      </Suspense>
      <div className="ml-auto flex items-center gap-2">
        {actions}
        <Link
          href="/"
          className="inline-flex h-8 press items-center gap-2 rounded-md px-2 text-sm whitespace-nowrap text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring sm:px-3"
        >
          <span className="sr-only sm:not-sr-only">View store</span>
          <ExternalLink aria-hidden="true" size={16} strokeWidth={1.5} />
        </Link>
      </div>
    </header>
  );
}
