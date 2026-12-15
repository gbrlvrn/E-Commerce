"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-lg flex-col items-start gap-4 rounded-md border border-border bg-surface p-8"
    >
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert aria-hidden="true" size={24} strokeWidth={1.5} />
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">This screen failed to load</h1>
        <p className="text-sm text-ink-muted">
          No changes were saved. Try again, and if it fails twice, share the reference below with whoever
          maintains the store.
        </p>
      </div>
      {error.digest ? (
        <p className="rounded-sm bg-surface-muted px-2 py-1 font-mono text-xs text-ink-muted">
          Reference {error.digest}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button onClick={() => retry()}>
          <RotateCcw aria-hidden="true" size={16} strokeWidth={1.5} /> Try again
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
