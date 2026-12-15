import { Eye } from "lucide-react";

import { DEMO_READ_ONLY_MESSAGE, demoAdminIsReadOnly, isDemoEmail } from "@/lib/auth/demo";
import { getCurrentUser } from "@/lib/auth/session";
import { env } from "@/lib/env";

/** A strip above the admin content when a read-only demo account is signed in. */
export async function DemoBanner() {
  const user = await getCurrentUser();
  if (!user || !isDemoEmail(user.email) || !demoAdminIsReadOnly(env.VERCEL_ENV, env.DEMO_READ_ONLY))
    return null;
  return (
    <p className="flex items-center gap-2 border-b border-border bg-surface-muted px-4 py-2 text-sm text-ink-muted md:px-8 print:hidden">
      <Eye aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
      <span>
        {DEMO_READ_ONLY_MESSAGE} Sign in as the demo customer to try checkout with Stripe test cards.
      </span>
    </p>
  );
}
