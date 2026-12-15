"use client";

import dynamic from "next/dynamic";

import { bucketLabels, type ChartGranularity } from "@/components/admin/chart-format";
import { Skeleton } from "@/components/ui/skeleton";

import { type Point, series } from "./customer-mix-series";

/** Recharts loads after the page is interactive; the legend and table render on the server. */
const CustomerMixPlot = dynamic(() => import("./customer-mix-plot").then((mod) => mod.CustomerMixPlot), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

/**
 * Orders per bucket split into first orders and repeat orders, stacked. The
 * chart is decorative for screen readers: the figures are in the table.
 */
export function CustomerMixChart({
  data,
  granularity,
  summary,
}: {
  data: Point[];
  granularity: ChartGranularity;
  summary: string;
}) {
  const labels = bucketLabels(granularity);
  return (
    <figure className="flex flex-col gap-4">
      <figcaption className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
        {series.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-xs" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </figcaption>
      <div className="h-[240px] w-full" role="img" aria-label={summary}>
        <CustomerMixPlot data={data} granularity={granularity} />
      </div>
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
                  First orders
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Repeat orders
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular">
              {data.map((point) => (
                <tr key={point.bucket} className="border-t border-border">
                  <th scope="row" className="py-1 pr-4 font-sans font-normal">
                    {labels.long(point.bucket)}
                  </th>
                  <td className="py-1 pr-4 text-right">{point.newOrders}</td>
                  <td className="py-1 text-right">{point.returningOrders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
