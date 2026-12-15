import { ArrowRight, Package, ShoppingCart } from "lucide-react";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { KpiCard } from "@/components/admin/kpi-card";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { OrderStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { orderDateTime } from "@/features/account/format";
import { DASHBOARD_RANGES, type DashboardRange, parseRange } from "@/features/admin/dashboard/metrics";
import { type DashboardData, getDashboard } from "@/features/admin/dashboard/queries";
import { param } from "@/features/admin/table/params";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const percent = new Intl.NumberFormat("en-PH", { style: "percent", maximumFractionDigits: 2 });

export default function AdminDashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const range = parseRange(param(await searchParams, "range"));
  const data = await getDashboard(range);
  const { kpis } = data;
  const comparison = `vs previous ${range} days`;
  const total = data.series.reduce((sum, point) => sum + point.revenue, 0);
  const best = data.series.reduce<(typeof data.series)[number] | undefined>(
    (top, point) => (top === undefined || point.revenue > top.revenue ? point : top),
    undefined,
  );

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description={`The last ${range} days, compared with the ${range} days before. Times are in Manila.`}
        actions={<RangePicker current={range} />}
      />

      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Revenue"
          value={formatMoney(kpis.revenue.value)}
          change={kpis.revenue.change}
          comparisonLabel={comparison}
        />
        <KpiCard
          label="Orders"
          value={String(kpis.orders.value)}
          change={kpis.orders.change}
          comparisonLabel={comparison}
        />
        <KpiCard
          label="Average order value"
          value={formatMoney(kpis.aov.value)}
          change={kpis.aov.change}
          comparisonLabel={comparison}
        />
        <KpiCard
          label="Conversion rate"
          value={kpis.conversion.value === null ? "No visits yet" : percent.format(kpis.conversion.value)}
          change={kpis.conversion.change}
          comparisonLabel={comparison}
        />
      </section>

      <section
        aria-labelledby="revenue-heading"
        className="mt-6 rounded-md border border-border bg-surface p-6"
      >
        <h2 id="revenue-heading" className="mb-4 text-sm font-medium">
          Revenue by day
        </h2>
        <RevenueChart
          data={data.series}
          summary={`Revenue over the last ${range} days totals ${formatMoney(total)}${
            best && best.revenue > 0 ? `, highest on ${best.day} at ${formatMoney(best.revenue)}` : ""
          }. The table below lists each day.`}
        />
      </section>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3">
        <RecentOrders orders={data.recentOrders} />
        <LowStock items={data.lowStock} />
      </div>
      <TopProducts products={data.topProducts} range={range} />
    </>
  );
}

function RangePicker({ current }: { current: DashboardRange }) {
  return (
    <nav aria-label="Date range" className="inline-flex rounded-md border border-border bg-surface p-1">
      {DASHBOARD_RANGES.map((range) => (
        <Link
          key={range}
          href={range === 30 ? "/admin" : `/admin?range=${range}`}
          aria-current={range === current ? "page" : undefined}
          className={cn(
            "rounded-sm px-3 py-1 text-sm text-ink-muted hover:text-ink focus-visible:focus-ring",
            range === current && "bg-surface-muted font-medium text-ink",
          )}
        >
          {range} days
        </Link>
      ))}
    </nav>
  );
}

function Panel({
  id,
  title,
  action,
  className,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("rounded-md border border-border bg-surface", className)}>
      <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
        <h2 id={id} className="text-sm font-medium">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function RecentOrders({ orders }: { orders: DashboardData["recentOrders"] }) {
  return (
    <Panel
      id="recent-orders"
      title="Recent orders"
      className="xl:col-span-2"
      action={
        <Link href="/admin/orders" className="text-sm text-ink-muted hover:text-ink focus-visible:focus-ring">
          All orders
        </Link>
      }
    >
      {orders.length === 0 ? (
        <EmptyState
          as="p"
          icon={ShoppingCart}
          title="No orders yet"
          description="Orders appear here the moment a customer completes checkout."
        >
          <Button asChild variant="secondary" size="sm">
            <Link href="/">
              Open the storefront <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
            </Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">The six most recent orders</caption>
            <thead className="text-xs text-ink-muted">
              <tr>
                <th scope="col" className="px-6 py-3 font-medium">
                  Order
                </th>
                <th scope="col" className="px-6 py-3 font-medium">
                  Customer
                </th>
                <th scope="col" className="px-6 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-right font-medium">
                  Total
                </th>
                <th scope="col" className="px-6 py-3 font-medium">
                  Placed
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.number} className="border-t border-border">
                  <td className="px-6 py-3 whitespace-nowrap">
                    <Link
                      href={`/admin/orders/${order.number}`}
                      className="rounded-xs font-mono underline-offset-4 hover:underline focus-visible:focus-ring"
                    >
                      {order.number}
                    </Link>
                  </td>
                  <td className="max-w-[220px] truncate px-6 py-3 text-ink-muted">{order.email}</td>
                  <td className="px-6 py-3">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular">{formatMoney(order.totalCents)}</td>
                  <td className="px-6 py-3 whitespace-nowrap text-ink-muted">
                    {orderDateTime.format(order.placedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function LowStock({ items }: { items: DashboardData["lowStock"] }) {
  return (
    <Panel
      id="low-stock"
      title="Low stock"
      action={
        <Link
          href="/admin/inventory?stock=low"
          className="text-sm text-ink-muted hover:text-ink focus-visible:focus-ring"
        >
          Inventory
        </Link>
      }
    >
      {items.length === 0 ? (
        <EmptyState
          as="p"
          icon={Package}
          title="Nothing running low"
          description="Variants drop in here when stock falls to their threshold."
        />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.variantId} className="flex items-center justify-between gap-4 px-6 py-3 text-sm">
              <div className="min-w-0">
                <Link
                  href={`/admin/products/${item.productId}`}
                  className="block truncate rounded-xs hover:underline focus-visible:focus-ring"
                >
                  {item.productName}
                </Link>
                <p className="truncate text-xs text-ink-muted">
                  {item.variantTitle} · <span className="font-mono">{item.sku}</span>
                </p>
              </div>
              <p
                className={cn(
                  "shrink-0 font-mono text-sm tabular",
                  item.stock === 0 ? "text-danger" : "text-warning",
                )}
              >
                {item.stock === 0 ? "Sold out" : `${item.stock} left`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function TopProducts({ products, range }: { products: DashboardData["topProducts"]; range: number }) {
  return (
    <Panel id="top-products" title={`Top products, last ${range} days`} className="mt-6">
      {products.length === 0 ? (
        <EmptyState
          as="p"
          icon={Package}
          title="No sales in this period"
          description="Best sellers show up here once orders come in."
        />
      ) : (
        <ol className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-5">
          {products.map((product, index) => (
            <li key={product.productId} className="flex items-center gap-3 bg-surface px-6 py-4">
              <span className="font-mono text-xs text-ink-muted tabular">{index + 1}</span>
              <div className="relative size-12 shrink-0 overflow-hidden rounded-xs bg-surface-muted">
                {product.imageUrl ? (
                  <Image src={product.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0">
                <Link
                  href={`/admin/products/${product.productId}`}
                  className="block truncate rounded-xs text-sm hover:underline focus-visible:focus-ring"
                >
                  {product.name}
                </Link>
                <p className="text-xs text-ink-muted tabular">
                  {product.units} sold ·{" "}
                  <span className="font-mono">{formatMoney(product.revenueCents)}</span>
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the dashboard" className="flex flex-col gap-6">
      <Skeleton className="h-12 w-3xs" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-[360px]" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3">
        <Skeleton className="h-[16rem] xl:col-span-2" />
        <Skeleton className="h-[16rem]" />
      </div>
    </div>
  );
}
