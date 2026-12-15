import "server-only";

import { redirect } from "next/navigation";

import { DEMO_READ_ONLY_MESSAGE, demoAdminIsReadOnly, isDemoEmail } from "@/lib/auth/demo";
import { can, type Permission } from "@/lib/auth/permissions";
import { authorize, AuthorizationError, type CurrentUser, getCurrentUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { rateLimit, retryMessage } from "@/lib/rate-limit";

type ActorResult = { user: CurrentUser; error?: never } | { user?: never; error: string };

/**
 * The first line of every admin Server Action: is this person signed in, does
 * their role allow this, are they not a read-only demo account (see
 * lib/auth/demo.ts), and are they within the rate limit. Returns a message
 * instead of throwing so the action can hand it back as a Result.
 */
export async function adminActor(permission: Permission): Promise<ActorResult> {
  let user: CurrentUser;
  try {
    user = await authorize(permission);
  } catch (error) {
    if (error instanceof AuthorizationError) return { error: error.message };
    throw error;
  }
  if (isDemoEmail(user.email) && demoAdminIsReadOnly(env.VERCEL_ENV, env.DEMO_READ_ONLY)) {
    return { error: DEMO_READ_ONLY_MESSAGE };
  }
  const limit = await rateLimit("admin", user.id);
  if (!limit.success) return { error: retryMessage(limit.retryAfter) };
  return { user };
}

/**
 * For admin pages and data functions: the signed-in staff member, or a
 * redirect to sign-in, or the 403 page when their role lacks the permission.
 */
export async function requirePermission(permission: Permission): Promise<CurrentUser> {
  try {
    return await authorize(permission);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      if (error.reason === "unauthenticated") redirect("/login?next=%2Fadmin");
      // Staff opening an admin-only page stay in the admin, with an explanation.
      const user = await getCurrentUser();
      redirect(can(user?.role, "admin:access") ? "/admin/no-access" : "/forbidden");
    }
    throw error;
  }
}
