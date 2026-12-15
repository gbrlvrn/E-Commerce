import "server-only";

import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { type Policy, rateLimit, retryMessage } from "@/lib/rate-limit";

/**
 * The first step of every account Server Action: who is asking, and are they
 * within their rate limit. Returns an error message instead of throwing so
 * actions can hand it straight back as a Result.
 */
export async function accountActor(
  policy: Extract<Policy, "account" | "sensitive"> = "account",
): Promise<{ user: CurrentUser; error?: never } | { user?: never; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session ended. Sign in again to continue." };
  const limit = await rateLimit(policy, user.id);
  if (!limit.success) return { error: retryMessage(limit.retryAfter) };
  return { user };
}
