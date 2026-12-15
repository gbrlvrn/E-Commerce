/**
 * Role-based access control. One matrix, used by the server (every data
 * function and Server Action) and by the UI (to hide what a role can't use).
 * The UI check is a convenience; the server check is the rule.
 */

export const ROLES = ["CUSTOMER", "STAFF", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "admin:access",
  "styleguide:view",
  "orders:read",
  "orders:update",
  "orders:refund",
  "products:read",
  "products:write",
  "inventory:adjust",
  "customers:read",
  "customers:write",
  "discounts:write",
  "reviews:moderate",
  "analytics:read",
  "settings:manage",
  "team:manage",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** STAFF run the shop day to day. Refunds, settings, the team and the audit log stay with ADMIN. */
const adminOnly = new Set<Permission>(["orders:refund", "settings:manage", "team:manage", "audit:read"]);

const matrix: Record<Role, ReadonlySet<Permission>> = {
  CUSTOMER: new Set(),
  STAFF: new Set(PERMISSIONS.filter((permission) => !adminOnly.has(permission))),
  ADMIN: new Set(PERMISSIONS),
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return matrix[role].has(permission);
}

export function permissionsFor(role: Role): Permission[] {
  return [...matrix[role]];
}

/** Where to send someone after they sign in, unless they asked for a specific page. */
export function homeFor(role: Role): string {
  return can(role, "admin:access") ? "/admin" : "/account";
}

/**
 * Only same-site relative paths are allowed as post-login redirects, so a
 * crafted ?next= can't send someone to another site.
 */
export function safeRedirectPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
