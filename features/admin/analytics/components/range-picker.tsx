"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { PRESET_LABELS, RANGE_PRESETS, type RangePreset } from "../range";

/**
 * Presets as links and a custom range as a plain GET form, so both work
 * before JavaScript loads and every view is a shareable URL.
 */
export function RangePicker({
  preset,
  from,
  to,
  today,
  error,
}: {
  preset: RangePreset | null;
  from: string;
  to: string;
  today: string;
  error: string | null;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <nav aria-label="Date range">
        <ul className="flex flex-wrap gap-1 rounded-sm border border-border bg-surface p-1">
          {RANGE_PRESETS.map((value) => (
            <li key={value}>
              <Link
                href={`/admin/analytics?range=${value}`}
                aria-current={preset === value ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-touch items-center rounded-xs px-3 text-sm focus-visible:focus-ring",
                  preset === value ? "bg-ink text-bg" : "text-ink-muted hover:text-ink",
                )}
              >
                {PRESET_LABELS[value]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <form action="/admin/analytics" className="flex flex-col gap-2" aria-label="Custom date range">
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor="range-from">From</Label>
            <Input id="range-from" type="date" name="from" defaultValue={from} max={today} required />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="range-to">To</Label>
            <Input id="range-to" type="date" name="to" defaultValue={to} max={today} required />
          </div>
          <Button type="submit" variant="secondary">
            Apply
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error} Showing the last 30 days.
          </p>
        ) : null}
      </form>
    </div>
  );
}
