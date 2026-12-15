import { Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderCard } from "@/features/account/components/order-card";
import { getOrderSummaries, ORDERS_PAGE_SIZE } from "@/features/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

export default function OrdersPage({ searchParams }: PageProps<"/account/orders">) {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-4xl tracking-display">Orders</h1>
      <Suspense fallback={<OrdersSkeleton />}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderList({ searchParams }: Pick<PageProps<"/account/orders">, "searchParams">) {
  const user = await requireUser("/account/orders");
  const raw = (await searchParams).page;
  const page = Math.min(50, Math.max(1, Number.parseInt(typeof raw === "string" ? raw : "1", 10) || 1));
  const { orders, total } = await getOrderSummaries(user, page);

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No orders yet"
        description="Everything you order shows up here, with its delivery progress."
        className="rounded-md border border-border"
      >
        <Button asChild variant="primary">
          <Link href="/shop">Browse the shop</Link>
        </Button>
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-ink-muted" aria-live="polite">
        Showing {orders.length} of {total} {total === 1 ? "order" : "orders"}
      </p>
      <ol className="flex flex-col gap-4">
        {orders.map((order) => (
          <li key={order.id}>
            <OrderCard order={order} />
          </li>
        ))}
      </ol>
      {orders.length < total ? (
        <Button asChild variant="secondary" className="self-center">
          <Link href={`/account/orders?page=${page + 1}`} scroll={false}>
            Show {Math.min(ORDERS_PAGE_SIZE, total - orders.length)} more
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your orders">
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} className="h-[110px] w-full" />
      ))}
    </div>
  );
}
