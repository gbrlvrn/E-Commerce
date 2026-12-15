import { ArrowLeft, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getCartView } from "@/features/cart/server";
import { PayButton } from "@/features/checkout/components/pay-button";
import { getCurrentUser } from "@/lib/auth/session";
import { isServiceConfigured } from "@/lib/env";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={
        strong ? "flex justify-between gap-4 text-base font-medium" : "flex justify-between gap-4 text-sm"
      }
    >
      <dt className={strong ? "text-ink" : "text-ink-muted"}>{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}

async function CheckoutReview() {
  const [cart, user] = await Promise.all([getCartView(), getCurrentUser()]);
  if (cart.lines.length === 0 && cart.notices.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Nothing to check out yet"
        description="Your cart is empty. Add a piece or two and come back."
      >
        <Button asChild variant="primary">
          <Link href="/shop">Browse the shop</Link>
        </Button>
      </EmptyState>
    );
  }
  if (cart.lines.length === 0) redirect("/cart");

  const paymentsReady = isServiceConfigured("stripe");
  const { totals } = cart;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-labelledby="review-heading" className="flex flex-col gap-4">
        <h2 id="review-heading" className="text-md font-medium">
          Review your order
        </h2>
        {cart.notices.length > 0 ? (
          <ul
            role="status"
            className="flex flex-col gap-1 rounded-sm border border-warning/40 bg-surface p-4 text-sm text-warning"
          >
            {cart.notices.map((notice) => (
              <li key={notice.variantId}>{notice.message}</li>
            ))}
          </ul>
        ) : null}
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {cart.lines.map((line) => (
            <li key={line.variantId} className="flex items-center gap-4 py-4">
              <div className="relative h-[100px] w-[80px] shrink-0 overflow-hidden rounded-sm bg-surface-muted">
                {line.image ? (
                  <Image src={line.image.url} alt="" fill sizes="80px" className="object-cover" />
                ) : null}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm font-medium">{line.productName}</p>
                <p className="text-sm text-ink-muted">
                  {line.variantTitle} · Qty {line.quantity}
                </p>
              </div>
              <p className="text-sm tabular">{formatMoney(line.lineTotalCents)}</p>
            </li>
          ))}
        </ul>
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 self-start rounded-xs text-sm text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:focus-ring"
        >
          <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} /> Edit cart
        </Link>
      </section>

      <section
        aria-labelledby="pay-heading"
        className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6"
      >
        <h2 id="pay-heading" className="text-md font-medium">
          Summary
        </h2>
        <dl className="flex flex-col gap-2">
          <SummaryRow label="Subtotal" value={formatMoney(totals.subtotalCents)} />
          {cart.discount ? (
            <SummaryRow
              label={`Discount (${cart.discount.code})`}
              value={`−${formatMoney(totals.discountCents)}`}
            />
          ) : null}
          <SummaryRow
            label="Shipping"
            value={totals.shippingCents === 0 ? "Free" : formatMoney(totals.shippingCents)}
          />
          <SummaryRow label="Total" value={formatMoney(totals.totalCents)} strong />
        </dl>
        <p className="text-xs text-ink-muted">
          Includes <span className="tabular">{formatMoney(totals.taxCents)}</span> VAT.
        </p>
        {cart.discountError ? <p className="text-sm text-danger">{cart.discountError}</p> : null}
        <p className="text-sm text-ink-muted">
          You’ll enter your shipping address and pay on Stripe’s secure page, then come straight back here.
          {user ? null : (
            <>
              {" "}
              <Link
                href="/login?next=/checkout"
                className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
              >
                Sign in
              </Link>{" "}
              to keep the order in your account.
            </>
          )}
        </p>
        {paymentsReady ? null : (
          <p role="note" className="rounded-sm bg-surface-muted p-3 text-sm text-ink-muted">
            Payments aren’t switched on in this environment. Add Stripe test keys to try checkout.
          </p>
        )}
        <PayButton attempt={crypto.randomUUID()} disabled={!paymentsReady || cart.discountError !== null} />
      </section>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-[100px]" />
        <Skeleton className="h-[100px]" />
      </div>
      <Skeleton className="h-[360px]" />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="container-page flex flex-col gap-8 py-12">
      <h1 className="font-display text-3xl">Checkout</h1>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutReview />
      </Suspense>
    </div>
  );
}
