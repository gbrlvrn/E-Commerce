import Link from "next/link";

import { cn } from "@/lib/utils";

export function Wordmark({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      aria-label={href === "/" ? "Nord & Clay, home" : "Nord & Clay"}
      className={cn(
        "inline-flex min-h-touch items-center rounded-xs font-display text-xl leading-none tracking-display text-ink focus-visible:focus-ring",
        className,
      )}
    >
      Nord <span className="mx-1 italic">&amp;</span> Clay
    </Link>
  );
}
