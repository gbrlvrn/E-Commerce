import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string;
  /** Fractional change vs the previous period, e.g. 0.124 for +12.4%. Null when there is nothing to compare. */
  change: number | null;
  comparisonLabel?: string;
}

const percent = new Intl.NumberFormat("en-PH", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

export function KpiCard({ label, value, change, comparisonLabel = "vs previous 30 days" }: KpiCardProps) {
  const direction = change === null || change === 0 ? "flat" : change > 0 ? "up" : "down";
  const Icon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus;

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-6">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="font-mono text-2xl font-medium tracking-tight tabular">{value}</p>
      <p className="flex items-center gap-1 text-xs text-ink-muted">
        <span
          className={cn(
            "inline-flex items-center gap-px font-medium",
            direction === "up" && "text-success",
            direction === "down" && "text-danger",
          )}
        >
          <Icon aria-hidden="true" size={16} strokeWidth={1.5} />
          {change === null ? "No prior data" : percent.format(change)}
        </span>
        {change === null ? null : <span>{comparisonLabel}</span>}
      </p>
    </div>
  );
}
