"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentProps, Suspense } from "react";

import { cn } from "@/lib/utils";

interface NavLinkProps extends Omit<ComponentProps<typeof Link>, "href"> {
  href: string;
  /** Match child routes too (e.g. /admin/orders/123 for /admin/orders). */
  matchNested?: boolean;
  activeClassName?: string;
}

export function isActivePath(pathname: string, href: string, matchNested: boolean): boolean {
  if (pathname === href) return true;
  return matchNested && href !== "/" && pathname.startsWith(`${href}/`);
}

function ActiveLink({ href, matchNested = true, className, activeClassName, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const active = isActivePath(pathname, href, matchNested);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(className, active && activeClassName)}
      {...props}
    />
  );
}

/**
 * A link that sets aria-current="page" when it points at the current route.
 * On routes whose params are only known at request time (an order number, say)
 * the pathname can't be read while prerendering, so the plain link renders
 * first and the active state streams in.
 */
export function NavLink(props: NavLinkProps) {
  const { href, matchNested: _matchNested, activeClassName: _activeClassName, ...rest } = props;
  return (
    <Suspense fallback={<Link href={href} {...rest} />}>
      <ActiveLink {...props} />
    </Suspense>
  );
}
