import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

interface PriceProps {
  /** Lowest price in cents. */
  cents: number;
  /** Highest price, when the product has a range. */
  maxCents?: number;
  compareAtCents?: number | null;
  className?: string;
}

/**
 * A price, a "From" price for ranges, or a sale price with the original struck
 * through. The struck price has screen-reader text so the meaning isn't visual only.
 */
export function Price({ cents, maxCents, compareAtCents, className }: PriceProps) {
  const isRange = maxCents !== undefined && maxCents > cents;
  const onSale = !isRange && compareAtCents != null && compareAtCents > cents;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-2 tabular", className)}>
      {isRange ? <span className="text-ink-muted">From</span> : null}
      <span className={cn(onSale && "text-accent")}>
        {onSale ? <span className="sr-only">Sale price </span> : null}
        {formatMoney(cents)}
      </span>
      {onSale ? (
        <s className="text-ink-muted">
          <span className="sr-only">Was </span>
          {formatMoney(compareAtCents)}
        </s>
      ) : null}
    </p>
  );
}
