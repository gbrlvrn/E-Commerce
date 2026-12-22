import Link from "next/link";

import { cn } from "@/lib/utils";

export function Wordmark({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      aria-label={href === "/" ? "Ecommerce, home" : "Ecommerce"}
      className={cn(
        "inline-flex min-h-touch shrink-0 items-center rounded-xs font-sans text-lg leading-none font-semibold tracking-display text-ink focus-visible:focus-ring sm:text-xl",
        className,
      )}
    >
      Ecommerce
    </Link>
  );
}
