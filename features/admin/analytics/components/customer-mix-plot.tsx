"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { bucketLabels, type ChartGranularity } from "@/components/admin/chart-format";

import { type Point, series } from "./customer-mix-series";

/** The Recharts part of CustomerMixChart, loaded only in the browser. */
export function CustomerMixPlot({ data, granularity }: { data: Point[]; granularity: ChartGranularity }) {
  const labels = bucketLabels(granularity);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="24%">
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="bucket"
          tickFormatter={labels.short}
          tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          minTickGap={16}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={40}
        />
        <Tooltip
          cursor={{ fill: "var(--surface-muted)" }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as Point | undefined;
            if (!active || !point) return null;
            return (
              <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-float">
                <p className="mb-1 font-medium text-ink">{labels.long(point.bucket)}</p>
                {series.map((item) => (
                  <p key={item.key} className="flex items-center gap-2 text-ink">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ background: item.color }}
                    />
                    <span className="font-mono tabular">{point[item.key]}</span>
                    <span className="text-ink-muted">{item.key === "newOrders" ? "first" : "repeat"}</span>
                  </p>
                ))}
              </div>
            );
          }}
        />
        {/* Stacked fills: a 2px surface stroke separates the segments; only the top end is rounded. */}
        <Bar
          dataKey="newOrders"
          stackId="orders"
          fill="var(--chart-1)"
          stroke="var(--surface)"
          strokeWidth={2}
          isAnimationActive={false}
        />
        <Bar
          dataKey="returningOrders"
          stackId="orders"
          fill="var(--chart-2)"
          stroke="var(--surface)"
          strokeWidth={2}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
