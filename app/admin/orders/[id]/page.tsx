import { ExternalLink, Printer } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Badge, OrderStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { orderDateTime } from "@/features/account/format";
import { requirePermission } from "@/features/admin/guard";
import { OrderActions } from "@/features/admin/orders/components/order-actions";
import { OrderNoteForm } from "@/features/admin/orders/components/order-note-form";
import { type AdminOrder, getAdminOrder } from "@/features/admin/orders/queries";
import { can } from "@/lib/auth/permissions";
import { formatMoney } from "@/lib/money";
import { orderNumberParam } from "@/lib/validations/order";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order ${decodeURIComponent(id)}` };
}

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const user = await requirePermission("orders:read");
  const number = orderNumberParam.safeParse(decodeURIComponent((await params).id));
  if (!number.success) notFound();
  const data = await getAdminOrder(number.data);
  if (!data) notFound();
  const { order } = data;

  return (
    <>
      <AdminPageHeader
        title={`Order ${order.number}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            Placed {orderDateTime.format(order.createdAt)}
          </span>
        }
        actions={
          <>
            <Button asChild variant="ghost">
              <Link href={`/admin/orders/${order.number}/packing-slip`}>
                <Printer aria-hidden="true" size={16} strokeWidth={1.5} />
                Packing slip
              </Link>
            </Button>
            <OrderActions
              number={order.number}
              status={order.status}
              totalCents={order.totalCents}
              canUpdate={can(user.role, "orders:update")}
              canRefundOrders={can(user.role, "orders:refund")}
            />
          </>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <Items data={data} />
          <Timeline data={data} canNote={can(user.role, "orders:update")} />
        </div>
        <div className="flex flex-col gap-6">
          <Customer data={data} />
          <AdminCard title="Shipping address">
            <address className="text-sm leading-relaxed not-italic">
              {order.shippingAddress.fullName}
              <br />
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? (
                <>
                  <br />
                  {order.shippingAddress.line2}
                </>
              ) : null}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.province}{" "}
              {order.shippingAddress.postalCode}
              <br />
              <span className="font-mono text-ink-muted">{order.shippingAddress.phone}</span>
            </address>
          </AdminCard>
          <AdminCard title="Delivery">
            {order.trackingNumber ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-ink-muted">Carrier</dt>
                <dd>{order.carrier}</dd>
                <dt className="text-ink-muted">Tracking</dt>
                <dd className="font-mono">{order.trackingNumber}</dd>
                {order.shippedAt ? (
                  <>
                    <dt className="text-ink-muted">Shipped</dt>
                    <dd>{orderDateTime.format(order.shippedAt)}</dd>
                  </>
                ) : null}
                {order.deliveredAt ? (
                  <>
                    <dt className="text-ink-muted">Delivered</dt>
                    <dd>{orderDateTime.format(order.deliveredAt)}</dd>
                  </>
                ) : null}
              </dl>
            ) : (
              <p className="text-sm text-ink-muted">
                Not shipped yet. Shipping asks for the carrier and tracking number.
              </p>
            )}
          </AdminCard>
          <AdminCard title="Payment">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
              <dt className="text-ink-muted">Paid</dt>
              <dd>{order.paidAt ? orderDateTime.format(order.paidAt) : "Not yet"}</dd>
              {order.refundedAt ? (
                <>
                  <dt className="text-ink-muted">Refunded</dt>
                  <dd>{orderDateTime.format(order.refundedAt)}</dd>
                </>
              ) : null}
              <dt className="text-ink-muted">Stripe</dt>
              <dd className="leading-5 truncate font-mono text-xs">
                {order.stripePaymentIntentId ?? "None"}
              </dd>
            </dl>
          </AdminCard>
        </div>
      </div>
    </>
  );
}

function Items({ data }: { data: AdminOrder }) {
  const { order, items } = data;
  const totals: [string, number, boolean?][] = [
    ["Subtotal", order.subtotalCents],
    [order.discountCode ? `Discount (${order.discountCode})` : "Discount", -order.discountCents],
    ["Shipping", order.shippingCents],
    ["Total", order.totalCents, true],
  ];
  return (
    <AdminCard title={`Items (${items.reduce((sum, item) => sum + item.quantity, 0)})`}>
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-3 first:pt-0">
            <div className="relative size-[56px] shrink-0 overflow-hidden rounded-xs bg-surface-muted">
              {item.imageUrl ? (
                <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              {item.productId ? (
                <Link
                  href={`/admin/products/${item.productId}`}
                  className="rounded-xs text-sm hover:underline focus-visible:focus-ring"
                >
                  {item.productName}
                </Link>
              ) : (
                <p className="text-sm">{item.productName}</p>
              )}
              <p className="text-xs text-ink-muted">
                {item.variantTitle} · <span className="font-mono">{item.sku}</span>
              </p>
            </div>
            <p className="font-mono text-sm text-ink-muted tabular">
              {item.quantity} × {formatMoney(item.unitPriceCents)}
            </p>
            <p className="w-24 text-right font-mono text-sm tabular">{formatMoney(item.lineTotalCents)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-4 ml-auto flex max-w-xs flex-col gap-1 border-t border-border pt-4 text-sm">
        {totals
          .filter(([label, cents]) => cents !== 0 || label === "Shipping" || label === "Total")
          .map(([label, cents, strong]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className={strong ? "font-medium" : "text-ink-muted"}>{label}</dt>
              <dd className={`font-mono tabular ${strong ? "font-medium" : ""}`}>
                {label === "Shipping" && cents === 0 ? "Free" : formatMoney(cents)}
              </dd>
            </div>
          ))}
        <p className="text-right text-xs text-ink-muted">Includes {formatMoney(order.taxCents)} VAT</p>
      </dl>
    </AdminCard>
  );
}

function Customer({ data }: { data: AdminOrder }) {
  const { order, customer, customerOrderCount } = data;
  return (
    <AdminCard title="Customer">
      <div className="flex flex-col gap-1 text-sm">
        <p className="font-medium">{customer?.name ?? order.shippingAddress.fullName}</p>
        <a
          href={`mailto:${order.email}`}
          className="w-fit rounded-xs text-ink-muted hover:underline focus-visible:focus-ring"
        >
          {order.email}
        </a>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-muted">
          {customer ? <Badge tone="neutral">Account</Badge> : <Badge tone="neutral">Guest checkout</Badge>}
          {customerOrderCount === 1 ? "First order" : `${customerOrderCount} orders in total`}
        </p>
        <Link
          href={`/admin/orders?q=${encodeURIComponent(order.email)}`}
          className="mt-2 inline-flex w-fit items-center gap-1 rounded-xs text-sm hover:underline focus-visible:focus-ring"
        >
          All their orders <ExternalLink aria-hidden="true" size={12} strokeWidth={1.5} />
        </Link>
      </div>
    </AdminCard>
  );
}

function Timeline({ data, canNote }: { data: AdminOrder; canNote: boolean }) {
  return (
    <AdminCard title="Timeline">
      {canNote ? (
        <div className="mb-6">
          <OrderNoteForm number={data.order.number} />
        </div>
      ) : null}
      <ol className="flex flex-col gap-4 border-l border-border pl-6">
        {data.events.map((event) => (
          <li key={event.id} className="relative flex flex-col gap-1">
            <span
              aria-hidden="true"
              className={`absolute top-2 -left-6 size-2 -translate-x-1/2 rounded-full ${
                event.customerVisible ? "bg-ink" : "bg-border-strong"
              }`}
            />
            <p className="text-sm whitespace-pre-line">
              {event.message ?? event.type.toLowerCase().replace("_", " ")}
            </p>
            <p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <time dateTime={event.createdAt.toISOString()}>{orderDateTime.format(event.createdAt)}</time>
              <span>· {event.actorName ?? "System"}</span>
              {event.customerVisible ? null : <Badge tone="neutral">Internal</Badge>}
            </p>
          </li>
        ))}
      </ol>
    </AdminCard>
  );
}

function OrderSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the order" className="flex flex-col gap-6">
      <Skeleton className="h-12 w-2xs" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-[24rem]" />
        <Skeleton className="h-[24rem]" />
      </div>
    </div>
  );
}
