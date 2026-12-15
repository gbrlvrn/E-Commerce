import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { orderDate } from "@/features/account/format";
import { requirePermission } from "@/features/admin/guard";
import { PrintButton } from "@/features/admin/orders/components/print-button";
import { getAdminOrder } from "@/features/admin/orders/queries";
import { site } from "@/lib/site";
import { orderNumberParam } from "@/lib/validations/order";

export async function generateMetadata({
  params,
}: PageProps<"/admin/orders/[id]/packing-slip">): Promise<Metadata> {
  const { id } = await params;
  return { title: `Packing slip ${decodeURIComponent(id)}` };
}

/** A one-page packing slip: no prices, so it can go in the box. */
export default function PackingSlipPage({ params }: PageProps<"/admin/orders/[id]/packing-slip">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-[800px] max-w-[720px]" />}>
      <PackingSlip params={params} />
    </Suspense>
  );
}

async function PackingSlip({ params }: { params: PageProps<"/admin/orders/[id]/packing-slip">["params"] }) {
  await requirePermission("orders:read");
  const number = orderNumberParam.safeParse(decodeURIComponent((await params).id));
  if (!number.success) notFound();
  const data = await getAdminOrder(number.data);
  if (!data) notFound();
  const { order, items } = data;
  const address = order.shippingAddress;

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link
          href={`/admin/orders/${order.number}`}
          className="rounded-xs text-sm text-ink-muted hover:text-ink focus-visible:focus-ring"
        >
          Back to {order.number}
        </Link>
        <PrintButton />
      </div>

      <article className="flex flex-col gap-8 rounded-md border border-border bg-surface p-12 text-ink print:border-0 print:p-0">
        <header className="flex items-start justify-between gap-6">
          <div>
            <p className="font-display text-2xl">Nord &amp; Clay</p>
            <p className="text-sm text-ink-muted">Handmade in Quezon City</p>
          </div>
          <div className="text-right">
            <h1 className="text-sm font-medium">Packing slip</h1>
            <p className="font-mono text-lg">{order.number}</p>
            <p className="text-sm text-ink-muted">{orderDate.format(order.createdAt)}</p>
          </div>
        </header>

        <section aria-labelledby="ship-to">
          <h2 id="ship-to" className="mb-2 text-xs font-medium tracking-wide text-ink-muted uppercase">
            Ship to
          </h2>
          <address className="text-base leading-relaxed not-italic">
            {address.fullName}
            <br />
            {address.line1}
            {address.line2 ? (
              <>
                <br />
                {address.line2}
              </>
            ) : null}
            <br />
            {address.city}, {address.province} {address.postalCode}
            <br />
            Philippines · <span className="font-mono">{address.phone}</span>
          </address>
        </section>

        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Items in this order</caption>
          <thead>
            <tr className="border-b border-ink text-xs text-ink-muted">
              <th scope="col" className="w-12 py-2 font-medium">
                Packed
              </th>
              <th scope="col" className="py-2 font-medium">
                Item
              </th>
              <th scope="col" className="py-2 font-medium">
                SKU
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Qty
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-border">
                <td className="py-3">
                  <span aria-hidden="true" className="inline-block size-4 rounded-xs border border-ink" />
                </td>
                <td className="py-3">
                  {item.productName}
                  <span className="block text-xs text-ink-muted">{item.variantTitle}</span>
                </td>
                <td className="py-3 font-mono text-xs">{item.sku}</td>
                <td className="py-3 text-right font-mono tabular">{item.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="border-t border-border pt-6 text-sm text-ink-muted">
          <p>
            Thank you for buying handmade. Every piece is glazed and fired by hand, so small marks and colour
            shifts are part of it. Questions or a problem with your order? Email {site.email} and quote{" "}
            {order.number}.
          </p>
        </footer>
      </article>
    </div>
  );
}
