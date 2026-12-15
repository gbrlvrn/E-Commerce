import Link from "next/link";

import { cn } from "@/lib/utils";

import type { CatalogCollection } from "../../types";

interface ShopHeaderProps {
  title: string;
  description: string;
  collections: CatalogCollection[];
  /** Slug of the current collection, or undefined on "Shop all". */
  current?: string;
}

/** Page title, intro and the collection switcher. Static: rendered at build time. */
export function ShopHeader({ title, description, collections, current }: ShopHeaderProps) {
  const links: { slug: string | undefined; name: string; href: string }[] = [
    { slug: undefined, name: "All", href: "/shop" },
    ...collections.map((collection) => ({
      slug: collection.slug,
      name: collection.name,
      href: `/shop/${collection.slug}`,
    })),
  ];

  return (
    <header className="flex flex-col gap-8 pt-12 pb-8 md:pt-16">
      <div className="grid gap-6 md:grid-cols-12">
        <h1 className="font-display text-4xl tracking-display md:col-span-6">{title}</h1>
        <p className="max-w-prose text-base text-ink-muted md:col-span-5 md:col-start-8 md:self-end">
          {description}
        </p>
      </div>
      <nav aria-label="Collections">
        <ul className="-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1">
          {links.map((link) => {
            const active = link.slug === current;
            return (
              <li key={link.href} className="shrink-0">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-touch press items-center rounded-sm border px-4 text-sm focus-visible:focus-ring",
                    active
                      ? "border-ink bg-ink text-surface"
                      : "border-border text-ink hover:border-border-strong hover:bg-surface-muted",
                  )}
                >
                  {link.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
