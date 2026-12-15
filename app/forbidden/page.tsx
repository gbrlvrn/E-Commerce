import type { Metadata } from "next";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { StatusPage } from "@/components/layout/status-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Team only", robots: { index: false, follow: false } };

/** Shown (with a 403 status, via proxy.ts) when a signed-in customer opens the admin. */
export default function ForbiddenPage() {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="container-page flex h-header items-center">
        <Wordmark />
      </header>
      <main id="main" tabIndex={-1} className="outline-none">
        <StatusPage
          code="403"
          title="This area is for the Nord & Clay team"
          description={
            <p>
              You’re signed in with a customer account. Your orders, addresses and wishlist are in your
              account.
            </p>
          }
        >
          <Button asChild>
            <Link href="/account">Go to your account</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">Back to the store</Link>
          </Button>
        </StatusPage>
      </main>
    </div>
  );
}
