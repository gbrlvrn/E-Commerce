import { ArrowLeft, Truck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderStatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderProgressBar } from "@/features/account/components/order-progress";
import { ReorderButton } from "@/features/account/components/reorder-button";
import { ReviewItemButton } from "@/features/reviews/components/review-item-button";
import { orderDate, orderDateTime } from "@/features/account/format";
import { getOrderDetail } from "@/features/account/queries";
import { eventLabel, orderProgress } from "@/features/account/timeline";
import { orderStatusLabels } from "@/features/orders/status";
import { getReviewableProducts } from "@/features/reviews/queries";
import { requireUser } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";
import { formatPhone } from "@/lib/validations/address";

export async function generateMetadata({ params }: PageProps<"/account/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order ${decodeURIComponent(id)}`, robots: { index: false } };
}

export default function OrderPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/account/orders"
        className="inline-flex items-center gap-2 self-start rounded-xs text-sm text-ink-muted hover:text-ink focus-visible:focus-ring"
      >
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} /> All orders
      </Link>
      <Suspense fallback={<OrderSkeleton />}>
        <OrderDetailView params={params} />
      </Suspense>
    </div>
  );
}

async function OrderDetailView({ params }: Pick<PageProps<"/account/orders/[id]">, "params">) {
  const number = decodeURIComponent((await params).id).toUpperCase();
  const user = await requireUser(`/account/orders/${number}`);
  const order = await getOrderDetail(user, number);
  // Someone else's order looks exactly like one that doesn't exist.
  if (!order) notFound();

  const progress = orderProgress(order.status, order.createdAt, order.events);
  const reviewable = order.status === "DELIVERED" ? await getReviewableProducts(user.id, order.items) : null;
  const address = order.shippingAddress;

  return (
    <article className="flex flex-col gap-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-4xl tracking-display">Order {order.number}</h1>
            <OrderStatusBadge status={order.status} label={orderStatusLabels[order.status]} />
          </div>
          <p className="text-ink-muted">
            Placed <time dateTime={order.createdAt.toISOString()}>{orderDate.format(order.createdAt)}</time>
          </p>
        </div>
        <ReorderButton orderNumber={order.number} />
      </header>

      <section aria-labelledby="progress-heading" className="flex flex-col gap-4">
        <h2 id="progress-heading" className="sr-only">
          Progress
        </h2>
        <OrderProgressBar progress={progress} status={order.status} />
        {order.trackingNumber ? (
          <p className="flex items-center gap-2 text-sm">
            <Truck aria-hidden="true" size={16} strokeWidth={1.5} className="text-ink-muted" />
            {order.carrier ?? "Courier"} tracking number{" "}
            <span className="font-medium tabular select-all">{order.trackingNumber}</span>
          </p>
        ) : null}
      </section>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="items-heading" className="flex flex-col gap-4">
          <h2 id="items-heading" className="text-lg font-medium">
            Items
          </h2>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {order.items.map((item) => {
              const canReview = item.productId !== null && reviewable?.has(item.productId) === true;
              return (
                <li key={item.id} className="flex gap-4 py-4">
                  <div className="relative h-[100px] w-[80px] shrink-0 overflow-hidden rounded-xs bg-surface-muted">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt="" fill sizes="80px" className="object-cover" />
                    ) : null}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                      {item.productSlug ? (
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="rounded-xs font-medium hover:underline hover:underline-offset-4 focus-visible:focus-ring"
                        >
                          {item.productName}
                        </Link>
                      ) : (
                        <span className="font-medium">{item.productName}</span>
                      )}
                      <span className="tabular">{formatMoney(item.lineTotalCents)}</span>
                    </div>
                    <p className="text-sm text-ink-muted">
                      {item.variantTitle} · {item.quantity} ×{" "}
                      <span className="tabular">{formatMoney(item.unitPriceCents)}</span>
                    </p>
                    {canReview && item.productId ? (
                      <div className="mt-2">
                        <ReviewItemButton
                          productId={item.productId}
                          productName={item.productName}
                          existing={reviewable?.get(item.productId) ?? null}
                        />
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <section aria-labelledby="timeline-heading" className="mt-6 flex flex-col gap-4">
            <h2 id="timeline-heading" className="text-lg font-medium">
              History
            </h2>
            <ol className="flex flex-col gap-4 border-l border-border pl-6">
              {[...order.events].reverse().map((event) => (
                <li key={event.id} className="relative flex flex-col gap-1">
                  <span
                    aria-hidden="true"
                    className="absolute top-2 -left-6 size-2 -translate-x-1/2 rounded-full bg-border-strong"
                  />
                  <span className="text-sm">{eventLabel(event)}</span>
                  <time dateTime={event.createdAt.toISOString()} className="text-xs text-ink-muted">
                    {orderDateTime.format(event.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          </section>
        </section>

        <aside className="flex flex-col gap-6">
          <section
            aria-labelledby="summary-heading"
            className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6"
          >
            <h2 id="summary-heading" className="text-base font-medium">
              Summary
            </h2>
            <dl className="flex flex-col gap-2 text-sm">
              <Row label="Subtotal" value={formatMoney(order.subtotalCents)} />
              {order.discountCents > 0 ? (
                <Row
                  label={order.discountCode ? `Discount (${order.discountCode})` : "Discount"}
                  value={`−${formatMoney(order.discountCents)}`}
                />
              ) : null}
              <Row
                label="Shipping"
                value={order.shippingCents === 0 ? "Free" : formatMoney(order.shippingCents)}
              />
              <div className="mt-2 flex justify-between gap-4 border-t border-border pt-3 text-base font-medium">
                <dt>Total</dt>
                <dd className="tabular">{formatMoney(order.totalCents)}</dd>
              </div>
            </dl>
            <p className="text-xs text-ink-muted">
              Includes <span className="tabular">{formatMoney(order.taxCents)}</span> VAT.
            </p>
          </section>

          <section
            aria-labelledby="address-heading"
            className="flex flex-col gap-2 rounded-md border border-border bg-surface p-6"
          >
            <h2 id="address-heading" className="text-base font-medium">
              Shipping to
            </h2>
            <address className="text-sm text-ink-muted not-italic">
              {address.fullName}
              <br />
              {address.line1}
              {address.line2 ? `, ${address.line2}` : ""}
              <br />
              {address.city}, {address.province} {address.postalCode}
              <br />
              <span className="tabular">{formatPhone(address.phone)}</span>
            </address>
            <p className="mt-2 text-sm text-ink-muted">
              Updates go to <span className="break-all text-ink">{order.email}</span>
            </p>
          </section>

          <p className="text-sm text-ink-muted">
            Something not right?{" "}
            <Link
              href={`/contact?topic=order&order=${order.number}`}
              className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
            >
              Write to the studio
            </Link>
            .
          </p>
        </aside>
      </div>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}

function OrderSkeleton() {
  return (
    <div className="flex flex-col gap-12" aria-busy="true" aria-label="Loading the order">
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-16 w-full" />
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Skeleton className="h-[260px]" />
        <Skeleton className="h-[220px]" />
      </div>
    </div>
  );
}
