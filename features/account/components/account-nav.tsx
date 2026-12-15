"use client";

import { Heart, LayoutGrid, MapPin, Package, Settings } from "lucide-react";

import { NavLink } from "@/components/layout/nav-link";

const items = [
  { href: "/account", label: "Overview", icon: LayoutGrid, nested: false },
  { href: "/account/orders", label: "Orders", icon: Package, nested: true },
  { href: "/account/addresses", label: "Addresses", icon: MapPin, nested: true },
  { href: "/account/settings", label: "Settings", icon: Settings, nested: true },
  { href: "/wishlist", label: "Wishlist", icon: Heart, nested: true },
] as const;

/** Sidebar on large screens, a scrollable row of tabs on small ones. */
export function AccountNav() {
  return (
    <nav
      aria-label="Account"
      className="-mx-gutter scrollbar-none overflow-x-auto px-gutter lg:mx-0 lg:overflow-visible lg:px-0"
    >
      <ul className="flex gap-1 border-b border-border lg:flex-col lg:border-b-0">
        {items.map(({ href, label, icon: Icon, nested }) => (
          <li key={href} className="shrink-0">
            <NavLink
              href={href}
              matchNested={nested}
              className="flex min-h-touch items-center gap-3 border-b-2 border-transparent px-3 text-sm whitespace-nowrap text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:focus-ring lg:rounded-sm lg:border-b-0 lg:hover:bg-surface-muted"
              activeClassName="border-ink text-ink lg:bg-surface-muted"
            >
              <Icon aria-hidden="true" size={16} strokeWidth={1.5} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
