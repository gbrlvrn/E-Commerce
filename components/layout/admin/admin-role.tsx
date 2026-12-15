"use client";

import { createContext, use, type ReactNode } from "react";

import type { Role } from "@/lib/auth/permissions";

const AdminRoleContext = createContext<Promise<Role | null> | null>(null);

/**
 * Hands the signed-in role to client components without blocking the admin
 * shell: the layout passes an unresolved promise, and only the components that
 * need the role suspend on it.
 */
export function AdminRoleProvider({
  rolePromise,
  children,
}: {
  rolePromise: Promise<Role | null>;
  children: ReactNode;
}) {
  return <AdminRoleContext value={rolePromise}>{children}</AdminRoleContext>;
}

/** Suspends until the role is known. Call inside a <Suspense> boundary. */
export function useAdminRole(): Role | null {
  const rolePromise = use(AdminRoleContext);
  if (!rolePromise) throw new Error("useAdminRole must be used inside AdminRoleProvider");
  return use(rolePromise);
}
