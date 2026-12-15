import { User } from "lucide-react";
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
    <p className="border-b border-border bg-surface-muted px-4 py-2 text-center text-xs text-ink-muted">
      Free shipping in the Philippines on orders over{" "}
      <span className="tabular">{formatMoney(site.freeShippingThresholdCents)}</span>
    </p>
  );
}

export function SiteHeader() {
  return (
    <header
      className="sticky top-0 z-40 border-b border-border bg-bg"
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="container-page grid h-header grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="flex items-center gap-1">
          <MobileNav />
          <nav aria-label="Main" className="hidden xl:block">
            <ul className="flex items-center gap-6">
              {storefrontNav.map((item) => (
                <li key={item.href}>
                  <NavLink
                    href={item.href}
                    // "Shop all" stays inactive on collection pages, which have their own item.
                    matchNested={item.href !== "/shop"}
                    className="inline-flex min-h-touch items-center rounded-xs text-sm whitespace-nowrap text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:focus-ring"
                    activeClassName="text-ink underline decoration-accent decoration-2 underline-offset-8"
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Wordmark />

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
