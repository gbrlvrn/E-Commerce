"use client";

import { Command } from "cmdk";
import {
  ArrowRight,
  ExternalLink,
  type LucideIcon,
  MessageSquareText,
  Package,
  Plus,
  ScrollText,
  Search,
  ShoppingCart,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

import { adminNav } from "@/components/layout/admin/admin-nav";
import { useAdminRole } from "@/components/layout/admin/admin-role";
import type { PaletteResults } from "@/features/admin/palette/search";
import { orderStatusLabels } from "@/features/orders/status";
import { can, type Permission, type Role } from "@/lib/auth/permissions";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

interface PaletteCommand {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
  /** Extra words that should find this command. */
  keywords?: string;
}

const goTo: PaletteCommand[] = [
  ...adminNav.flatMap((group) =>
    group.items.map((item) => ({
      label: item.label,
      href: item.href,
      icon: item.icon,
      permission: item.permission,
    })),
  ),
  {
    label: "Team",
    href: "/admin/settings/team",
    icon: Users,
    permission: "team:manage",
    keywords: "staff people",
  },
  {
    label: "Audit log",
    href: "/admin/settings/audit",
    icon: ScrollText,
    permission: "audit:read",
    keywords: "history",
  },
];

const actions: PaletteCommand[] = [
  {
    label: "New product",
    href: "/admin/products/new",
    icon: Plus,
    permission: "products:write",
    keywords: "add create",
  },
  {
    label: "New discount",
    href: "/admin/discounts/new",
    icon: Plus,
    permission: "discounts:write",
    keywords: "add create code coupon",
  },
  {
    label: "Invite a teammate",
    href: "/admin/settings/team",
    icon: UserPlus,
    permission: "team:manage",
    keywords: "staff add",
  },
  {
    label: "Reviews waiting for approval",
    href: "/admin/reviews?status=PENDING",
    icon: MessageSquareText,
    permission: "reviews:moderate",
    keywords: "moderate pending",
  },
  { label: "View the store", href: "/", icon: ExternalLink, keywords: "storefront shop" },
];

const MIN_QUERY = 2;
const DEBOUNCE_MS = 200;
const emptyResults: PaletteResults = { orders: [], customers: [], products: [] };

function matches(command: PaletteCommand, query: string): boolean {
  const haystack = `${command.label} ${command.keywords ?? ""}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

const itemClasses = cn(
  "flex min-h-touch cursor-pointer items-center gap-3 rounded-md px-3 text-sm text-ink",
  "data-[selected=true]:bg-surface-muted",
);
const groupClasses = cn(
  "px-2 pb-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1",
  "[&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-ink-muted",
);

type SearchState = "idle" | "loading" | "done" | "error";

/** The palette's contents. Loaded on first open by command-palette.tsx, so cmdk stays out of the admin's first load. */
export function PaletteBody({ onNavigate }: { onNavigate: (href: string) => void }) {
  const role: Role | null = useAdminRole();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PaletteResults>(emptyResults);
  const [state, setState] = useState<SearchState>("idle");
  const [error, setError] = useState<string | null>(null);
  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < MIN_QUERY) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/admin/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const body: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
              ? body.error
              : "Search isn’t available right now.";
          setError(message);
          setState("error");
          return;
        }
        setResults(body as PaletteResults);
        setState("done");
      } catch (caught) {
        if (controller.signal.aborted) return;
        console.error("[palette] search failed", caught);
        setError("Search isn’t available right now.");
        setState("error");
      }
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  const allowed = (command: PaletteCommand) => can(role, command.permission ?? "admin:access");
  const visibleGoTo = goTo.filter((command) => allowed(command) && matches(command, trimmed));
  const visibleActions = actions.filter((command) => allowed(command) && matches(command, trimmed));
  const searching = trimmed.length >= MIN_QUERY;
  const found = searching && state === "done" ? results : emptyResults;
  const nothing =
    visibleGoTo.length +
      visibleActions.length +
      found.orders.length +
      found.customers.length +
      found.products.length ===
    0;

  const item = (key: string, href: string, icon: LucideIcon, label: string, detail?: string) => {
    const Icon = icon;
    return (
      <Command.Item key={key} value={key} onSelect={() => onNavigate(href)} className={itemClasses}>
        <Icon aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {detail ? <span className="shrink-0 text-xs text-ink-muted">{detail}</span> : null}
      </Command.Item>
    );
  };

  return (
    <Command label="Search and commands" shouldFilter={false} loop className="flex min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
        <Command.Input
          value={query}
          onValueChange={(value) => {
            setQuery(value);
            if (value.trim().length >= MIN_QUERY) {
              setState("loading");
            } else {
              setState("idle");
              setResults(emptyResults);
            }
          }}
          placeholder="Search orders, customers, products, or jump to a page"
          className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle md:text-sm"
        />
      </div>
      <Command.List className="max-h-[min(28rem,60dvh)] overflow-y-auto overscroll-contain py-2">
        {state === "loading" && searching ? (
          <Command.Loading>
            <p className="px-6 py-2 text-xs text-ink-muted">Searching…</p>
          </Command.Loading>
        ) : null}
        {state === "error" && error ? (
          <p role="alert" className="px-6 py-2 text-xs text-danger">
            {error}
          </p>
        ) : null}
        {nothing && state !== "loading" ? (
          <p className="px-6 py-8 text-center text-sm text-ink-muted">
            {searching ? `Nothing matches “${trimmed}”.` : "Type to search."}
          </p>
        ) : null}

        {found.orders.length > 0 ? (
          <Command.Group heading="Orders" className={groupClasses}>
            {found.orders.map((order) =>
              item(
                `order-${order.number}`,
                `/admin/orders/${order.number}`,
                ShoppingCart,
                `${order.number} · ${order.email}`,
                `${orderStatusLabels[order.status]} · ${formatMoney(order.totalCents)}`,
              ),
            )}
          </Command.Group>
        ) : null}
        {found.customers.length > 0 ? (
          <Command.Group heading="Customers" className={groupClasses}>
            {found.customers.map((customer) =>
              item(
                `customer-${customer.id}`,
                `/admin/customers/${customer.id}`,
                Users,
                customer.name,
                customer.email,
              ),
            )}
          </Command.Group>
        ) : null}
        {found.products.length > 0 ? (
          <Command.Group heading="Products" className={groupClasses}>
            {found.products.map((product) =>
              item(
                `product-${product.id}`,
                `/admin/products/${product.id}`,
                Package,
                product.name,
                product.status === "PUBLISHED" ? undefined : product.status.toLowerCase(),
              ),
            )}
          </Command.Group>
        ) : null}
        {visibleGoTo.length > 0 ? (
          <Command.Group heading="Go to" className={groupClasses}>
            {visibleGoTo.map((command) =>
              item(`go-${command.href}`, command.href, command.icon, command.label),
            )}
          </Command.Group>
        ) : null}
        {visibleActions.length > 0 ? (
          <Command.Group heading="Actions" className={groupClasses}>
            {visibleActions.map((command) =>
              item(`action-${command.label}`, command.href, command.icon, command.label),
            )}
          </Command.Group>
        ) : null}
      </Command.List>
      <p className="flex items-center gap-2 border-t border-border px-4 py-2 text-xs text-ink-muted">
        <ArrowRight aria-hidden="true" size={12} strokeWidth={1.5} />
        Arrow keys to move, Enter to open, Esc to close.
      </p>
    </Command>
  );
}
