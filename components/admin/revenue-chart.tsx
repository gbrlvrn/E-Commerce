"use client";

import dynamic from "next/dynamic";

import { Skeleton } from "@/components/ui/skeleton";

import { formatMoney } from "@/lib/money";

import { bucketLabels, type ChartGranularity } from "./chart-format";
import type { Point } from "./revenue-plot";

export { bucketLabels, type ChartGranularity } from "./chart-format";

/**
 * Recharts is the heaviest thing in the admin, so the plot is split out and
 * fetched after the page is interactive. The caption and the table fallback
 * render on the server straight away; the skeleton holds the plot's height.
 */
const RevenuePlot = dynamic(() => import("./revenue-plot").then((mod) => mod.RevenuePlot), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

/**
 * Daily revenue for the period, with the previous period as a faint dashed
 * line. The chart is decorative for screen readers: the same figures are in
 * the table under it.
 */
export function RevenueChart({
  data,
  summary,
  granularity = "day",
}: {
  data: Point[];
  summary: string;
  granularity?: ChartGranularity;
}) {
  const labels = bucketLabels(granularity);
  return (
    <figure className="flex flex-col gap-4">
      <div className="h-[280px] w-full" role="img" aria-label={summary}>
        <RevenuePlot data={data} granularity={granularity} />
      </div>
      <figcaption className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-px w-4 bg-ink" />
          This period
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="w-4 border-t border-dashed border-ink-subtle" />
          Previous period
        </span>
      </figcaption>
      <details className="text-sm">
        <summary className="w-fit cursor-pointer rounded-xs text-ink-muted hover:text-ink focus-visible:focus-ring">
          Show as a table
        </summary>
        <div className="mt-3 max-h-[16rem] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-ink-muted">
              <tr>
                <th scope="col" className="py-1 pr-4 font-medium">
                  {labels.column}
                </th>
                <th scope="col" className="py-1 pr-4 text-right font-medium">
                  Revenue
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Previous period
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular">
              {data.map((point) => (
                <tr key={point.day} className="border-t border-border">
                  <th scope="row" className="py-1 pr-4 font-sans font-normal">
                    {labels.long(point.day)}
                  </th>
                  <td className="py-1 pr-4 text-right">{formatMoney(point.revenue)}</td>
                  <td className="py-1 text-right text-ink-muted">{formatMoney(point.previous)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
