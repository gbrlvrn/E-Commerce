"use client";

import { AnimatePresence, m } from "motion/react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { gridClasses } from "./grid";

import { useShopState } from "./shop-state";

/**
 * The results grid. Cards are server-rendered and passed in; this only adds
 * the layout animation, so when a filter removes cards the rest glide into
 * place instead of jumping. Under reduced motion they simply swap.
 */
export function ProductGrid({ items }: { items: { id: string; card: ReactNode }[] }) {
  const { isPending } = useShopState();
  return (
    <ul
      className={cn(gridClasses, "transition-opacity duration-[var(--dur-base)]", isPending && "opacity-60")}
      aria-busy={isPending}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item) => (
          <m.li
            key={item.id}
            layout="position"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transitions.base}
          >
            {item.card}
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

export function LoadMore({ shown, total }: { shown: number; total: number }) {
  const { query, navigate, isPending } = useShopState();
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-ink-muted tabular">
        Showing {shown} of {total}
      </p>
      {shown < total ? (
        <Button
          variant="secondary"
          size="lg"
          disabled={isPending}
          onClick={() => navigate({ ...query, page: query.page + 1 })}
        >
          {isPending ? <Spinner size={16} /> : null}
          Load more
        </Button>
      ) : null}
    </div>
  );
}
