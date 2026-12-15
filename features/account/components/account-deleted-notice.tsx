"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/** Confirms a deleted account once, then tidies the URL. Render inside Suspense. */
export function AccountDeletedNotice() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const deleted = params.get("account") === "deleted";

  useEffect(() => {
    if (!deleted) return;
    toast.success("Your account has been deleted", {
      id: "account-deleted",
      description: "Thanks for having been a customer. You’re welcome back any time.",
    });
    router.replace(pathname, { scroll: false });
  }, [deleted, pathname, router]);

  return null;
}
