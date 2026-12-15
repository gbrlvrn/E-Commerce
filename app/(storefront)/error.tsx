"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { StatusPage } from "@/components/layout/status-page";
import { Button } from "@/components/ui/button";

export default function StorefrontError({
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
    <StatusPage
      code={error.digest ? `Error ${error.digest}` : "Error"}
      title="Something cracked on our side."
      description={
        <p>
          The page didn’t load, and it isn’t anything you did. Trying again usually fixes it. If it keeps
          happening, email us and include the error code above.
        </p>
      }
    >
      <Button size="lg" onClick={() => retry()}>
        <RotateCcw aria-hidden="true" size={16} strokeWidth={1.5} /> Try again
      </Button>
      <Button asChild size="lg" variant="ghost">
        <Link href="/">Go to the home page</Link>
      </Button>
    </StatusPage>
  );
}
