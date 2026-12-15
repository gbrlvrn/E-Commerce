"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatMoney } from "@/lib/money";

import { bucketLabels, type ChartGranularity, compactMoney } from "./chart-format";

export interface Point {
  day: string;
  revenue: number;
  previous: number;
}

/** The Recharts part of RevenueChart, loaded only in the browser (see revenue-chart.tsx). */
export function RevenuePlot({ data, granularity }: { data: Point[]; granularity: ChartGranularity }) {
  const labels = bucketLabels(granularity);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ink)" stopOpacity={0.14} />
            <stop offset="100%" stopColor="var(--ink)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="day"
          tickFormatter={labels.short}
          tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
        />
        <YAxis
          tickFormatter={(cents: number) => compactMoney.format(cents / 100)}
          tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={64}
        />
        <Tooltip
          cursor={{ stroke: "var(--border-strong)" }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as Point | undefined;
            if (!active || !point) return null;
            return (
              <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-float">
                <p className="font-medium text-ink">{labels.long(point.day)}</p>
                <p className="font-mono text-ink tabular">{formatMoney(point.revenue)}</p>
                <p className="font-mono text-ink-muted tabular">Previous: {formatMoney(point.previous)}</p>
              </div>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="previous"
          stroke="var(--ink-subtle)"
          strokeDasharray="4 4"
          fill="none"
          strokeWidth={1}
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="var(--ink)"
          fill="url(#revenue-fill)"
          strokeWidth={1.5}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
