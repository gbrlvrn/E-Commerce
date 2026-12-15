"use client";

import "./globals.css";

/**
 * Last-resort boundary when the root layout itself fails. It replaces the
 * whole document, so it can't rely on fonts or providers.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        <main className="container-page flex min-h-dvh flex-col justify-center gap-6 py-24">
          <p className="font-mono text-sm text-ink-muted">
            {error.digest ? `Error ${error.digest}` : "Error"}
          </p>
          <h1 className="max-w-2xl text-3xl font-medium text-balance">
            Nord &amp; Clay is having trouble loading.
          </h1>
          <p className="max-w-prose text-md text-ink-muted">
            It isn’t anything you did. Please try again in a moment.
          </p>
          <div>
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex h-12 press items-center rounded-md bg-ink px-6 text-base font-medium text-surface hover:bg-ink/85 focus-visible:focus-ring"
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
