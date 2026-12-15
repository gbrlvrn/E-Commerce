import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A titled panel on admin detail pages. */
export function AdminCard({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-md border border-border bg-surface p-6", className)}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-sm font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
