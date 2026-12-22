import { ArrowRight, Truck, User } from "lucide-react";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { NavLink } from "@/components/layout/nav-link";
import { SearchButton } from "@/features/catalog/components/search/search-button";
import { formatMoney } from "@/lib/money";
import { site, storefrontNav } from "@/lib/site";
import { cn } from "@/lib/utils";

import { WishlistSlot } from "@/features/wishlist/components/wishlist-slot";

import { CartSlot } from "./cart-slot";
import { MobileNav } from "./mobile-nav";

export const iconLinkClasses = cn(
  "inline-flex size-touch press items-center justify-center rounded-md text-ink hover:bg-surface-muted focus-visible:focus-ring",
);

export function AnnouncementBar() {
  return (
    <div className="border-b border-border bg-surface-muted px-4">
      <Link
        href="/shipping-returns"
        className="mx-auto flex min-h-touch w-fit items-center justify-center gap-2 rounded-sm py-2 text-center text-xs text-ink-muted hover:text-ink focus-visible:focus-ring"
      >
        <Truck aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
        <span>
          Free PH shipping on orders over{" "}
          <span className="font-medium tabular">{formatMoney(site.freeShippingThresholdCents)}</span>
        </span>
        <ArrowRight aria-hidden="true" size={14} className="shrink-0" />
      </Link>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header
      className="sticky top-0 z-40 border-b border-border bg-surface"
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="container-page flex min-h-header flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 xl:gap-x-6">
        <div className="flex items-center gap-2">
          <MobileNav />
          <Wordmark />
        </div>
        <nav aria-label="Main" className="hidden justify-center xl:flex">
          <ul className="flex items-center gap-1">
            {storefrontNav.map((item) => (
              <li key={item.href}>
                <NavLink
                  href={item.href}
                  // "Shop all" stays inactive on collection pages, which have their own item.
                  matchNested={item.href !== "/shop"}
                  className="storefront-nav-link relative inline-flex min-h-touch items-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink focus-visible:focus-ring"
                  activeClassName="bg-surface-muted text-ink"
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-end gap-1">
          <SearchButton className={iconLinkClasses} />
          <WishlistSlot className={cn(iconLinkClasses, "relative hidden sm:inline-flex")} />
          <Link href="/account" className={cn(iconLinkClasses, "hidden sm:inline-flex")}>
            <User aria-hidden="true" size={20} strokeWidth={1.5} />
            <span className="sr-only">Account</span>
          </Link>
          <CartSlot />
        </div>
      </div>
    </header>
  );
}
