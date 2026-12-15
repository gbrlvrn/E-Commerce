"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Fragment, Suspense, useSyncExternalStore, type ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { NavLink } from "@/components/layout/nav-link";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { can, type Permission } from "@/lib/auth/permissions";

import { adminNav, type AdminNavItem } from "./admin-nav";
import { useAdminRole } from "./admin-role";

const STORAGE_KEY = "nc-admin-sidebar";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readCollapsed(): boolean {
  return window.localStorage.getItem(STORAGE_KEY) === "collapsed";
}

function setCollapsed(collapsed: boolean) {
  window.localStorage.setItem(STORAGE_KEY, collapsed ? "collapsed" : "expanded");
  listeners.forEach((listener) => listener());
}

export function useSidebarCollapsed(): boolean {
  return useSyncExternalStore(subscribe, readCollapsed, () => false);
}

function NavItem({
  item,
  collapsed,
  onNavigate,
}: {
  item: AdminNavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const link = (
    <NavLink
      href={item.href}
      matchNested={item.href !== "/admin"}
      onClick={onNavigate}
      className={cn(
        "flex min-h-touch items-center gap-3 rounded-md px-3 text-sm text-ink-muted md:min-h-8",
        "transition-colors duration-150 hover:bg-surface-muted hover:text-ink focus-visible:focus-ring",
        collapsed && "justify-center px-0",
      )}
      activeClassName="bg-surface-muted font-medium text-ink"
    >
      <Icon aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
      <span className={cn("truncate", collapsed && "sr-only")}>{item.label}</span>
    </NavLink>
  );
  return (
    <li>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      ) : (
        link
      )}
    </li>
  );
}

/** Renders its children only when the signed-in role has one of the permissions. */
function Permitted({ permissions, children }: { permissions: Permission[]; children: ReactNode }) {
  const role = useAdminRole();
  return permissions.some((permission) => can(role, permission)) ? children : null;
}

/**
 * Items without a permission are part of the static shell. Restricted items
 * (and groups made only of them) wait for the role, so staff never see a
 * link to a page they can't open.
 */
export function AdminNavList({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      {adminNav.map((group) => {
        const restricted = group.items.flatMap((item) => (item.permission ? [item.permission] : []));
        const content = (
          <div className="flex flex-col gap-1">
            <p
              className={cn(
                "px-3 text-xs font-medium text-ink-muted transition-opacity duration-150",
                collapsed && "sr-only",
              )}
            >
              {group.label}
            </p>
            <ul className="flex flex-col gap-px">
              {group.items.map((item) =>
                item.permission && restricted.length < group.items.length ? (
                  <Suspense key={item.href} fallback={null}>
                    <Permitted permissions={[item.permission]}>
                      <NavItem item={item} collapsed={collapsed} onNavigate={onNavigate} />
                    </Permitted>
                  </Suspense>
                ) : (
                  <NavItem key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />
                ),
              )}
            </ul>
          </div>
        );
        return restricted.length === group.items.length ? (
          <Suspense key={group.label} fallback={null}>
            <Permitted permissions={restricted}>{content}</Permitted>
          </Suspense>
        ) : (
          <Fragment key={group.label}>{content}</Fragment>
        );
      })}
    </div>
  );
}

/**
 * Desktop sidebar. Collapses to an icon rail with a width transition (the one
 * place the spec asks for a layout animation); the choice is remembered.
 */
export function AdminSidebar() {
  const collapsed = useSidebarCollapsed();

  return (
    <aside
      aria-label="Admin"
      data-collapsed={collapsed || undefined}
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface lg:flex print:hidden",
        "transition-[width] duration-250 ease-in-out",
        collapsed ? "w-[72px]" : "w-[240px]",
      )}
    >
      <div
        className={cn(
          "flex h-header items-center border-b border-border px-4",
          collapsed && "justify-center px-0",
        )}
      >
        {collapsed ? (
          <span aria-hidden="true" className="font-display text-xl">
            N<span className="italic">&amp;</span>C
          </span>
        ) : (
          <Wordmark href="/admin" />
        )}
      </div>
      <nav aria-label="Admin sections" className="flex-1 overflow-x-hidden overflow-y-auto p-3">
        <AdminNavList collapsed={collapsed} />
      </nav>
      <div className="border-t border-border p-3">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          className={cn(
            "flex min-h-8 w-full press items-center gap-3 rounded-md px-3 text-sm text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
          ) : (
            <PanelLeftClose aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
          )}
          <span className={cn(collapsed && "sr-only")}>
            {collapsed ? "Expand sidebar" : "Collapse sidebar"}
          </span>
        </button>
      </div>
    </aside>
  );
}
