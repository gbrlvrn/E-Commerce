import { Download } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import { AdminCard } from "@/components/admin/admin-card";
import { KpiCard } from "@/components/admin/kpi-card";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BarList } from "@/features/admin/analytics/components/bar-list";
import { CustomerMixChart } from "@/features/admin/analytics/components/customer-mix-chart";
import { RangePicker } from "@/features/admin/analytics/components/range-picker";
import { type AnalyticsData, getAnalytics } from "@/features/admin/analytics/queries";
import { type AnalyticsRange, parseAnalyticsRange } from "@/features/admin/analytics/range";
import { manilaDay } from "@/features/admin/dashboard/metrics";
import { requirePermission } from "@/features/admin/guard";
import { param } from "@/features/admin/table/params";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Analytics" };

const percent = new Intl.NumberFormat("en-PH", { style: "percent", maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat("en-PH");
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);
const dayLabel = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export default function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  return (
    <>
      <AdminPageHeader
        title="Analytics"
        description="Sales, the storefront funnel and customers for any date range."
      />
      <Suspense fallback={<AnalyticsSkeleton />}>
        <Analytics searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Analytics({ searchParams }: { searchParams: PageProps<"/admin/analytics">["searchParams"] }) {
  await requirePermission("analytics:read");
  const params = await searchParams;
  await io();
  const now = new Date();
  const range = parseAnalyticsRange(
    { range: param(params, "range"), from: param(params, "from"), to: param(params, "to") },
    now,
  );
  const data = await getAnalytics(range);
  const query = range.preset ? `range=${range.preset}` : `from=${range.from}&to=${range.to}`;
  const comparison = `vs the previous ${range.days} days`;

  return (
    <div className="flex flex-col gap-6">
      <RangePicker
        preset={range.preset}
        from={range.from}
        to={range.to}
        today={manilaDay(now)}
        error={range.error}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          {dayLabel.format(asDate(range.from))} to {dayLabel.format(asDate(range.to))} ({range.days} days),
          compared with the {range.days} days before. Days are in Manila time.
        </p>
        <Button asChild variant="secondary" size="sm">
          <a href={`/admin/analytics/export?${query}`} download>
            <Download aria-hidden="true" size={14} strokeWidth={1.5} />
            Export CSV
          </a>
        </Button>
      </div>

      <section
        aria-label="Key figures"
        className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Revenue"
          value={formatMoney(data.kpis.revenue.value)}
          change={data.kpis.revenue.change}
          comparisonLabel={comparison}
        />
        <KpiCard
          label="Orders"
          value={integer.format(data.kpis.orders.value)}
          change={data.kpis.orders.change}
          comparisonLabel={comparison}
        />
        <KpiCard
          label="Average order value"
          value={formatMoney(data.kpis.averageOrder.value)}
          change={data.kpis.averageOrder.change}
          comparisonLabel={comparison}
        />
        <KpiCard
          label="Conversion rate"
          value={
            data.kpis.conversion.value === null ? "No visits" : percent.format(data.kpis.conversion.value)
          }
          change={data.kpis.conversion.change}
          comparisonLabel={comparison}
        />
      </section>

      <Revenue data={data} range={range} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <Funnel data={data} />
        <Collections data={data} />
      </div>
      <Customers data={data} range={range} />
    </div>
  );
}

const granularityWord = { day: "day", week: "week", month: "month" } as const;

function Revenue({ data, range }: { data: AnalyticsData; range: AnalyticsRange }) {
  const best = data.series.reduce(
    (top, point) => (point.revenue > (top?.revenue ?? -1) ? point : top),
    data.series[0],
  );
  return (
    <AdminCard title={`Revenue by ${granularityWord[range.granularity]}`}>
      <RevenueChart
        data={data.series.map((point) => ({
          day: point.bucket,
          revenue: point.revenue,
          previous: point.previous,
        }))}
        granularity={range.granularity}
        summary={`Revenue from ${range.from} to ${range.to} totals ${formatMoney(data.kpis.revenue.value)}${
          best && best.revenue > 0
            ? `, highest in the ${granularityWord[range.granularity]} of ${best.bucket}`
            : ""
        }. The table below lists every ${granularityWord[range.granularity]}.`}
      />
    </AdminCard>
  );
}

function Funnel({ data }: { data: AnalyticsData }) {
  const visits = data.funnel[0]?.visitors ?? 0;
  return (
    <AdminCard title="Conversion funnel">
      <p className="mb-4 text-xs text-ink-muted">
        Anonymous visitors per day who reached each step. A visitor who comes back another day counts again.
        {data.trackingFrom ? ` Tracking started on ${dayLabel.format(asDate(data.trackingFrom))}.` : ""}
      </p>
      <BarList
        caption="Conversion funnel"
        headers={["Step", "Visitors", "Of visits", "From last step"]}
        emptyText="No visits in this range yet."
        rows={
          visits === 0
            ? []
            : data.funnel.map((step, index) => {
                const before = index === 0 ? null : (data.funnel[index - 1]?.visitors ?? 0);
                return {
                  label: step.label,
                  value: step.visitors,
                  cells: [
                    integer.format(step.visitors),
                    percent.format(step.visitors / visits),
                    before === null || before === 0 ? "" : percent.format(step.visitors / before),
                  ],
                };
              })
        }
      />
    </AdminCard>
  );
}

function Collections({ data }: { data: AnalyticsData }) {
  const total = data.collections.reduce((sum, row) => sum + row.revenue, 0);
  return (
    <AdminCard title="Sales by collection">
      <p className="mb-4 text-xs text-ink-muted">Item sales before order discounts and shipping.</p>
      <BarList
        caption="Sales by collection"
        headers={["Collection", "Sales", "Share", "Units"]}
        emptyText="No sales in this range."
        rows={data.collections.map((row) => ({
          label: row.name,
          value: row.revenue,
          cells: [
            formatMoney(row.revenue),
            total === 0 ? "" : percent.format(row.revenue / total),
            integer.format(row.units),
          ],
        }))}
      />
    </AdminCard>
  );
}

function Customers({ data, range }: { data: AnalyticsData; range: AnalyticsRange }) {
  const { customers } = data;
  const orders = customers.newOrders + customers.returningOrders;
  const revenue = customers.newRevenueCents + customers.returningRevenueCents;
  const stats: [string, string, string][] = [
    ["New customers", integer.format(customers.newCustomers), "Placed their first order in this range"],
    ["Returning customers", integer.format(customers.returningCustomers), "Had ordered before"],
    [
      "Revenue from returning",
      revenue === 0 ? "None" : percent.format(customers.returningRevenueCents / revenue),
      `${formatMoney(customers.returningRevenueCents)} of ${formatMoney(revenue)}`,
    ],
    [
      "Repeat orders",
      orders === 0 ? "None" : percent.format(customers.returningOrders / orders),
      `${customers.returningOrders} of ${orders} orders`,
    ],
  ];
  return (
    <AdminCard title="New and returning customers">
      <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value, hint]) => (
          <div key={label} className="flex flex-col gap-1">
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className="font-mono text-lg tabular">{value}</dd>
            <dd className="text-xs text-ink-muted">{hint}</dd>
          </div>
        ))}
      </dl>
      <CustomerMixChart
        data={customers.series}
        granularity={range.granularity}
        summary={`${customers.newOrders} first orders and ${customers.returningOrders} repeat orders from ${range.from} to ${range.to}. The table below lists every ${granularityWord[range.granularity]}.`}
      />
      <p className="mt-4 text-xs text-ink-muted">
        Customers are matched by email, so guest and account orders count as one person.
      </p>
    </AdminCard>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading analytics">
      <Skeleton className="h-[44px] w-full" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-[8rem]" />
        ))}
      </div>
      <Skeleton className="h-[24rem]" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-[20rem]" />
        <Skeleton className="h-[20rem]" />
      </div>
    </div>
  );
}
