import { ArrowRight, Heart, LayoutDashboard, MapPin, Package, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderCard } from "@/features/account/components/order-card";
import {
  getDefaultAddress,
  getOrderSummaries,
  getOwnReviews,
  getWishlistCount,
} from "@/features/account/queries";
import { can } from "@/lib/auth/permissions";
import { reviewStatusBadge } from "@/features/reviews/eligibility";
import { requireUser } from "@/lib/auth/session";
import { formatPhone } from "@/lib/validations/address";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const linkClasses =
  "inline-flex items-center gap-1 rounded-xs text-sm text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:focus-ring";

export default function AccountPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const user = await requireUser("/account");
  const [{ orders, total }, address, wishlistCount, ownReviews] = await Promise.all([
    getOrderSummaries(user, 1),
    getDefaultAddress(user.id),
    getWishlistCount(user.id),
    getOwnReviews(user),
  ]);
  const latest = orders[0];
  const first = user.name.split(" ")[0] || user.name;

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl tracking-display">Hello, {first}</h1>
        <p className="text-ink-muted">
          Signed in as <span className="break-all text-ink">{user.email}</span>
        </p>
      </header>

      {can(user.role, "admin:access") ? (
        <div className="flex flex-col items-start gap-4 rounded-md border border-border bg-surface-muted p-6">
          <p className="text-ink-muted">
            You’re on the Nord &amp; Clay team, so the back office is open to you.
          </p>
          <Button asChild>
            <Link href="/admin">
              <LayoutDashboard aria-hidden="true" size={16} strokeWidth={1.5} />
              Open the admin
            </Link>
          </Button>
        </div>
      ) : null}

      <section aria-labelledby="latest-order" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="latest-order" className="text-lg font-medium">
            Latest order
          </h2>
          {total > 1 ? (
            <Link href="/account/orders" className={linkClasses}>
              All {total} orders <ArrowRight aria-hidden="true" size={14} strokeWidth={1.5} />
            </Link>
          ) : null}
        </div>
        {latest ? (
          <OrderCard order={latest} />
        ) : (
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="When you place an order, you’ll be able to follow it from here."
            className="rounded-md border border-border"
          >
            <Button asChild variant="primary">
              <Link href="/shop">Browse the shop</Link>
            </Button>
          </EmptyState>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section
          aria-labelledby="default-address"
          className="flex flex-col gap-3 rounded-md border border-border bg-surface p-6"
        >
          <h2 id="default-address" className="flex items-center gap-2 text-base font-medium">
            <MapPin aria-hidden="true" size={16} strokeWidth={1.5} /> Default address
          </h2>
          {address ? (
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
          ) : (
            <p className="text-sm text-ink-muted">Save an address to check out faster.</p>
          )}
          <Link href="/account/addresses" className={`${linkClasses} mt-auto self-start`}>
            {address ? "Manage addresses" : "Add an address"}
          </Link>
        </section>

        <section
          aria-labelledby="wishlist-summary"
          className="flex flex-col gap-3 rounded-md border border-border bg-surface p-6"
        >
          <h2 id="wishlist-summary" className="flex items-center gap-2 text-base font-medium">
            <Heart aria-hidden="true" size={16} strokeWidth={1.5} /> Wishlist
          </h2>
          <p className="text-sm text-ink-muted">
            {wishlistCount === 0
              ? "Tap the heart on any piece to keep it here."
              : `${wishlistCount} ${wishlistCount === 1 ? "piece" : "pieces"} saved for later.`}
          </p>
          <Link href="/wishlist" className={`${linkClasses} mt-auto self-start`}>
            {wishlistCount === 0 ? "Browse the shop" : "View wishlist"}
          </Link>
        </section>
      </div>

      {ownReviews.length > 0 ? (
        <section aria-labelledby="your-reviews" className="flex flex-col gap-4">
          <h2 id="your-reviews" className="text-lg font-medium">
            Your reviews
          </h2>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {ownReviews.map((review) => (
              <li key={review.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <Link
                    href={`/products/${review.productSlug}#reviews`}
                    className="rounded-xs text-sm font-medium hover:underline hover:underline-offset-4 focus-visible:focus-ring"
                  >
                    {review.productName}
                  </Link>
                  <p className="flex items-center gap-2 text-sm text-ink-muted">
                    <span className="inline-flex items-center gap-1 tabular">
                      <Star aria-hidden="true" size={14} strokeWidth={1.5} className="fill-current" />
                      {review.rating}
                      <span className="sr-only"> out of 5 stars</span>
                    </span>
                    <span className="truncate">“{review.title}”</span>
                  </p>
                </div>
                <Badge tone={reviewStatusBadge[review.status].tone}>
                  {reviewStatusBadge[review.status].label}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div>
        <SignOutButton />
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-12" aria-busy="true" aria-label="Loading your account">
      <Skeleton className="h-12 w-1/2" />
      <Skeleton className="h-[110px] w-full" />
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-[160px]" />
        <Skeleton className="h-[160px]" />
      </div>
    </div>
  );
}
