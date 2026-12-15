import "server-only";

import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { cache } from "react";

import { db } from "@/db/client";
import { users } from "@/db/schema";

import { can, homeFor, isRole, safeRedirectPath, type Permission, type Role } from "./permissions";
import { auth } from "./server";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
}

/**
 * The signed-in user for this request, or null. Cached per request so layouts,
 * pages and data functions can all call it without repeat lookups.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const requestHeaders = await headers();
  // Session validation compares expiry with the current time: read it at request time, not while prerendering.
  await io();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { user } = session;
  // The session cookie caches the user for five minutes. The role is read
  // fresh so removing someone from the team, or changing their role, applies
  // on their next request rather than when the cache runs out.
  const [current] = await db.select({ role: users.role }).from(users).where(eq(users.id, user.id)).limit(1);
  if (!current) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    role: isRole(current.role) ? current.role : "CUSTOMER",
  };
});

/** For pages: sends signed-out visitors to /login and brings them back afterwards. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** For sign-in and sign-up pages: someone already signed in goes where they were headed. */
export async function redirectIfSignedIn(next: string | undefined): Promise<void> {
  const user = await getCurrentUser();
  if (user) redirect(safeRedirectPath(next, homeFor(user.role)));
}

export class AuthorizationError extends Error {
  constructor(
    readonly reason: "unauthenticated" | "forbidden",
    readonly permission?: Permission,
  ) {
    super(reason === "unauthenticated" ? "Sign in to continue." : "You don’t have permission to do that.");
    this.name = "AuthorizationError";
  }
}

/**
 * For data functions and Server Actions: throws instead of redirecting, so the
 * caller maps it to a Result. Every admin query and mutation starts with this.
 */
export async function authorize(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthorizationError("unauthenticated", permission);
  if (!can(user.role, permission)) throw new AuthorizationError("forbidden", permission);
  return user;
}
