import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Size skeletons with the same classes as the real content so nothing shifts
 * when data arrives. The shimmer stops under prefers-reduced-motion.
 */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-shimmer rounded-sm bg-surface-muted",
        "bg-[linear-gradient(90deg,transparent_0%,rgb(255_255_255/0.6)_50%,transparent_100%)] bg-size-[200%_100%] bg-no-repeat",
        className,
      )}
      {...props}
    />
  );
}
