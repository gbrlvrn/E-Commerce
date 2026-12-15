import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { OrderStatusBadge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";

import { orderStatusLabels } from "../../orders/status";
import type { OrderSummary } from "../queries";
import { orderDate } from "../format";

/** One order in a list: number, date, status, thumbnails and total. The whole card is the link. */
export function OrderCard({ order }: { order: OrderSummary }) {
  const shown = order.thumbnails.slice(0, 4);
  const more = order.thumbnails.length - shown.length;
  return (
    <article className="group relative flex flex-col gap-4 rounded-md border border-border bg-surface p-4 transition-colors duration-150 sm:flex-row sm:items-center sm:p-6 pointer-fine:hover:border-border-strong">
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-base font-medium">
            <Link
              href={`/account/orders/${order.number}`}
              className="rounded-xs after:absolute after:inset-0 after:rounded-md focus-visible:focus-ring"
            >
              Order {order.number}
            </Link>
          </h3>
          <OrderStatusBadge status={order.status} label={orderStatusLabels[order.status]} />
        </div>
        <p className="text-sm text-ink-muted">
          <time dateTime={order.createdAt.toISOString()}>{orderDate.format(order.createdAt)}</time> ·{" "}
          {order.itemCount} {order.itemCount === 1 ? "item" : "items"} ·{" "}
          <span className="tabular">{formatMoney(order.totalCents)}</span>
        </p>
      </div>
      <div className="flex items-center gap-2" aria-hidden="true">
        {shown.map((thumbnail, index) => (
          <div
            key={`${thumbnail.url}-${index}`}
            className="relative h-[60px] w-[48px] overflow-hidden rounded-xs bg-surface-muted"
          >
            <Image src={thumbnail.url} alt="" fill sizes="48px" className="object-cover" />
          </div>
        ))}
        {more > 0 ? <span className="px-1 text-sm text-ink-muted">+{more}</span> : null}
        <ChevronRight size={20} strokeWidth={1.5} className="ml-2 text-ink-muted" />
      </div>
    </article>
  );
}
