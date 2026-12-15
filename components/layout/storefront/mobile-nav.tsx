"use client";

import { Heart, Menu, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { NavLink } from "@/components/layout/nav-link";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { storefrontNav } from "@/lib/site";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex size-touch press items-center justify-center rounded-md text-ink hover:bg-surface-muted focus-visible:focus-ring xl:hidden">
        <Menu aria-hidden="true" size={20} strokeWidth={1.5} />
        <span className="sr-only">Open menu</span>
      </SheetTrigger>
      <SheetContent side="left" title="Menu">
        <nav aria-label="Main" className="flex flex-col p-6">
          <ul className="flex flex-col">
            {storefrontNav.map((item) => (
              <li key={item.href}>
                <NavLink
                  href={item.href}
                  // "Shop all" stays inactive on collection pages, which have their own item.
                  matchNested={item.href !== "/shop"}
                  onClick={close}
                  className="flex min-h-12 items-center rounded-xs font-display text-2xl tracking-display text-ink focus-visible:focus-ring"
                  activeClassName="text-accent"
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <Separator className="my-6" />
          <ul className="flex flex-col gap-1 text-base">
            <li>
              <Link
                href="/account"
                onClick={close}
                className="flex min-h-touch items-center gap-3 rounded-xs focus-visible:focus-ring"
              >
                <User aria-hidden="true" size={20} strokeWidth={1.5} /> Account
              </Link>
            </li>
            <li>
              <Link
                href="/wishlist"
                onClick={close}
                className="flex min-h-touch items-center gap-3 rounded-xs focus-visible:focus-ring"
              >
                <Heart aria-hidden="true" size={20} strokeWidth={1.5} /> Wishlist
              </Link>
            </li>
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
