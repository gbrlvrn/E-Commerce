"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/** Sign-in and account pages: a failure here must never look like a wrong password. */
export default function AuthError({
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
    <div role="alert" className="flex flex-col items-start gap-4">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert aria-hidden="true" size={24} strokeWidth={1.5} />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl tracking-display text-balance">This page didn’t load</h1>
        <p className="text-sm text-ink-muted">
          The problem is on our side, not with your details. Nothing was submitted. Try again in a moment.
        </p>
      </div>
      {error.digest ? (
        <p className="rounded-sm bg-surface-muted px-2 py-1 font-mono text-xs text-ink-muted">
          Reference {error.digest}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => retry()}>
          <RotateCcw aria-hidden="true" size={16} strokeWidth={1.5} /> Try again
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">Back to the store</Link>
        </Button>
      </div>
    </div>
  );
}
