import type { Metadata } from "next";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { StatusPage } from "@/components/layout/status-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="container-page flex h-header items-center border-b border-border">
        <Wordmark />
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <StatusPage
          code="404"
          title="This page has gone back to the kiln."
          description={
            <p>
              The link may be old, or the piece it pointed to has sold out and been retired. Everything we
              currently make is in the shop.
            </p>
          }
        >
          <Button asChild size="lg">
            <Link href="/shop">Browse the shop</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/">Go to the home page</Link>
          </Button>
        </StatusPage>
      </main>
    </div>
  );
}
