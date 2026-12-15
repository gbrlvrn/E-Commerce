import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { AddressBook } from "@/features/account/components/address-book";
import { getAddresses } from "@/features/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your addresses", robots: { index: false } };

export default function AddressesPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl tracking-display">Addresses</h1>
        <p className="text-ink-muted">Your default address is filled in for you at checkout.</p>
      </header>
      <Suspense fallback={<AddressesSkeleton />}>
        <Addresses />
      </Suspense>
    </div>
  );
}

async function Addresses() {
  const user = await requireUser("/account/addresses");
  return <AddressBook initial={await getAddresses(user)} />;
}

function AddressesSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Loading your addresses">
      <Skeleton className="h-[220px]" />
      <Skeleton className="h-[220px]" />
    </div>
  );
}
