import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not found" };

/** An order, customer, product or discount that doesn't exist (or was deleted), shown inside the admin frame. */
export default function AdminNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-start gap-4 rounded-md border border-border bg-surface p-8">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
        <SearchX aria-hidden="true" size={24} strokeWidth={1.5} />
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">Nothing here</h1>
        <p className="text-sm text-ink-muted">
          This record doesn’t exist. It may have been deleted, or the link is wrong.
        </p>
      </div>
      <div className="flex gap-2">
        <Button asChild>
          <Link href="/admin">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
