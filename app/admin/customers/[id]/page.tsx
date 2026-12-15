import { LogIn, ShoppingBag, Star } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Badge, OrderStatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { orderDate, orderDateTime } from "@/features/account/format";
import { CustomerBadges } from "@/features/admin/customers/components/customer-badges";
import { CustomerNotes } from "@/features/admin/customers/components/customer-notes";
import { CustomerTags } from "@/features/admin/customers/components/customer-tags";
import {
  type CustomerDetail,
  getCustomer,
  getMentionableStaff,
  getTagOptions,
  TIMELINE_LIMIT,
  type TimelineEntry,
} from "@/features/admin/customers/queries";
import { requirePermission } from "@/features/admin/guard";
import { can } from "@/lib/auth/permissions";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<CustomerSkeleton />}>
      <Customer params={params} />
    </Suspense>
  );
}

const idSchema = z.string().min(1).max(64);

async function Customer({ params }: { params: PageProps<"/admin/customers/[id]">["params"] }) {
  const user = await requirePermission("customers:read");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  await io();
  const [data, staff, tagOptions] = await Promise.all([
    getCustomer(id, new Date()),
    getMentionableStaff(),
    getTagOptions(),
  ]);
  if (!data) notFound();
  const { customer } = data;
  const canWrite = can(user.role, "customers:write");

  return (
    <>
      <AdminPageHeader
        title={customer.name}
        description={`Customer since ${orderDate.format(customer.createdAt)}`}
        actions={<CustomerBadges segments={customer.segments} tags={[]} />}
      />
      <Stats data={data} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          <AdminCard title="Notes">
            <CustomerNotes
              customerId={customer.id}
              notes={data.notes}
              staff={staff}
              currentUserId={user.id}
              isAdmin={user.role === "ADMIN"}
              canWrite={canWrite}
            />
          </AdminCard>
          <Activity entries={data.timeline} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <AdminCard title="Tags">
            <CustomerTags
              customerId={customer.id}
              tags={customer.tags}
              options={tagOptions}
              canWrite={canWrite}
            />
          </AdminCard>
          <Contact data={data} />
          <Addresses data={data} />
        </div>
      </div>
    </>
  );
}

function Stats({ data }: { data: CustomerDetail }) {
  const { customer, rules } = data;
  // [label, value, hint, numeric]: numbers in mono, dates in the body face.
  const stats: [string, string, string | undefined, boolean][] = [
    [
      "Lifetime value",
      formatMoney(customer.lifetimeValueCents),
      `VIP above ${formatMoney(rules.vipLifetimeValueCents)}`,
      true,
    ],
    ["Orders", String(customer.orderCount), "Paid, not refunded or cancelled", true],
    [
      "Average order",
      customer.orderCount > 0 ? formatMoney(customer.averageOrderCents) : "None",
      undefined,
      true,
    ],
    [
      "First order",
      customer.firstOrderAt ? orderDate.format(customer.firstOrderAt) : "None",
      undefined,
      false,
    ],
    [
      "Last order",
      customer.lastOrderAt ? orderDate.format(customer.lastOrderAt) : "None",
      `At risk after ${rules.atRiskDays} days`,
      false,
    ],
    ["Last seen", customer.lastSeenAt ? orderDate.format(customer.lastSeenAt) : "Never", undefined, false],
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3 xl:grid-cols-6">
      {stats.map(([label, value, hint, numeric]) => (
        <div key={label} className="flex min-w-0 flex-col gap-1 bg-surface p-4">
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd
            className={numeric ? "font-mono text-base break-all tabular sm:text-lg" : "text-base font-medium"}
          >
            {value}
          </dd>
          {hint ? <dd className="text-xs text-ink-muted">{hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

const icons = { order: ShoppingBag, review: Star, "sign-in": LogIn } as const;

function describe(entry: TimelineEntry) {
  switch (entry.kind) {
    case "order":
      return (
        <span className="flex flex-wrap items-center gap-2">
          Placed order{" "}
          <Link
            href={`/admin/orders/${entry.number}`}
            className="rounded-xs font-mono underline-offset-4 hover:underline focus-visible:focus-ring"
          >
            {entry.number}
          </Link>
          <span className="font-mono tabular">{formatMoney(entry.totalCents)}</span>
          <OrderStatusBadge status={entry.status} />
        </span>
      );
    case "review":
      return (
        <span className="flex flex-wrap items-center gap-2">
          Reviewed{" "}
          <Link
            href={`/admin/products/${entry.productId}`}
            className="rounded-xs underline-offset-4 hover:underline focus-visible:focus-ring"
          >
            {entry.productName}
          </Link>
          <span>{entry.rating} of 5 stars</span>
          <Badge
            tone={
              entry.status === "APPROVED" ? "success" : entry.status === "PENDING" ? "warning" : "neutral"
            }
          >
            {entry.status === "APPROVED" ? "Approved" : entry.status === "PENDING" ? "Pending" : "Rejected"}
          </Badge>
        </span>
      );
    case "sign-in":
      return "Signed in";
  }
}

function Activity({ entries }: { entries: TimelineEntry[] }) {
  return (
    <AdminCard title="Activity">
      {entries.length === 0 ? (
        <p className="text-sm text-ink-muted">No orders, reviews or sign-ins yet.</p>
      ) : (
        <>
          <ol className="flex flex-col gap-4">
            {entries.map((entry) => {
              const Icon = icons[entry.kind];
              return (
                <li key={`${entry.kind}-${entry.id}`} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-muted"
                  >
                    <Icon size={14} strokeWidth={1.5} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="text-sm">{describe(entry)}</div>
                    <time dateTime={entry.at.toISOString()} className="text-xs text-ink-muted">
                      {orderDateTime.format(entry.at)}
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>
          {entries.length === TIMELINE_LIMIT ? (
            <p className="mt-4 text-xs text-ink-muted">Showing the latest {TIMELINE_LIMIT} events.</p>
          ) : null}
        </>
      )}
    </AdminCard>
  );
}

function Contact({ data }: { data: CustomerDetail }) {
  const { customer } = data;
  return (
    <AdminCard title="Contact">
      <dl className="flex flex-col gap-3 text-sm">
        <div>
          <dt className="text-xs text-ink-muted">Email</dt>
          <dd className="flex flex-wrap items-center gap-2 break-all">
            <a
              href={`mailto:${customer.email}`}
              className="rounded-xs underline-offset-4 hover:underline focus-visible:focus-ring"
            >
              {customer.email}
            </a>
            <Badge tone={customer.emailVerified ? "success" : "warning"}>
              {customer.emailVerified ? "Verified" : "Not verified"}
            </Badge>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Phone</dt>
          <dd>{customer.phone ?? <span className="text-ink-muted">Not given</span>}</dd>
        </div>
      </dl>
    </AdminCard>
  );
}

function Addresses({ data }: { data: CustomerDetail }) {
  return (
    <AdminCard title="Addresses">
      {data.addresses.length === 0 ? (
        <p className="text-sm text-ink-muted">No saved addresses.</p>
      ) : (
        <ul className="flex flex-col gap-4 text-sm">
          {data.addresses.map((address) => (
            <li key={address.id} className="flex flex-col">
              <span className="flex items-center gap-2 font-medium">
                {address.label ?? address.fullName}
                {address.isDefault ? <Badge>Default</Badge> : null}
              </span>
              <span>{address.fullName}</span>
              <span className="text-ink-muted">
                {[address.line1, address.line2, address.city, address.province, address.postalCode]
                  .filter(Boolean)
                  .join(", ")}
              </span>
              <span className="text-ink-muted">{address.phone}</span>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}

function CustomerSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading customer">
      <Skeleton className="h-8 w-2xs" />
      <Skeleton className="h-[6rem] w-full" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Skeleton className="h-[24rem]" />
        <Skeleton className="h-[16rem]" />
      </div>
    </div>
  );
}
