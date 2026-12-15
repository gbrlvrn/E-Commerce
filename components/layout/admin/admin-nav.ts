import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  type LucideIcon,
  MessageSquareText,
  Package,
  Settings,
  ShoppingCart,
  TicketPercent,
  Users,
} from "lucide-react";

import type { Permission } from "@/lib/auth/permissions";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Hidden from roles without this permission. The page checks it again on the server. */
  permission?: Permission;
}

export const adminNav: { label: string; items: AdminNavItem[] }[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Commerce",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes },
      { href: "/admin/discounts", label: "Discounts", icon: TicketPercent },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/reviews", label: "Reviews", icon: MessageSquareText },
    ],
  },
  {
    label: "Store",
    items: [{ href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings:manage" }],
  },
];

const labels = new Map(adminNav.flatMap((group) => group.items).map((item) => [item.href, item.label]));

const segmentLabels: Record<string, string> = {
  new: "New",
  "packing-slip": "Packing slip",
  history: "Stock history",
  team: "Team",
  audit: "Audit log",
  "no-access": "Admins only",
};

/**
 * A record's own segment (a product or customer id) reads as what the page is;
 * the page heading names the record. Order numbers are readable, so they stay.
 */
const recordLabels: Record<string, string> = { products: "Edit", discounts: "Edit", customers: "Customer" };

/** Breadcrumb trail for an admin pathname, e.g. /admin/orders/NC-10234. */
export function adminBreadcrumbs(pathname: string): { href: string; label: string }[] {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs: { href: string; label: string }[] = [];
  segments.forEach((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const label =
      labels.get(href) ??
      segmentLabels[segment] ??
      recordLabels[segments[index - 1] ?? ""] ??
      decodeURIComponent(segment);
    crumbs.push({ href, label: index === 0 ? "Dashboard" : label });
  });
  return crumbs;
}
