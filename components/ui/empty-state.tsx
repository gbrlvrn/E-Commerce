import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  /** The next action: every empty state offers one. */
  children?: ReactNode;
  className?: string;
  /** Heading level for the title, to fit the page outline. */
  as?: "h1" | "h2" | "h3" | "p";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
  as: Title = "h2",
}: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 px-6 py-12 text-center", className)}>
      {Icon ? (
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
          <Icon aria-hidden="true" size={24} strokeWidth={1.5} />
        </span>
      ) : null}
      <div className="flex max-w-sm flex-col gap-1">
        <Title className="text-md font-medium text-ink">{title}</Title>
        {description ? <p className="text-sm text-ink-muted">{description}</p> : null}
      </div>
      {children ? <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}
