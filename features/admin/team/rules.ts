import { createHash, randomBytes } from "node:crypto";

import type { Role } from "@/lib/auth/permissions";

export const INVITE_TTL_DAYS = 7;
export const STAFF_ROLES = ["STAFF", "ADMIN"] as const satisfies readonly Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];

export const ROLE_LABELS: Record<StaffRole, string> = { STAFF: "Staff", ADMIN: "Admin" };

/**
 * A new invite token. Only the hash is stored, so a leaked database can't be
 * used to accept invitations; the token itself only travels in the email.
 */
export function createInviteToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInviteToken(token) };
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** A well-formed token: 32 random bytes in base64url. Anything else is rejected before a lookup. */
export function isInviteToken(value: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function inviteExpiry(now: Date): Date {
  return new Date(now.getTime() + INVITE_TTL_DAYS * 86_400_000);
}

export type InviteState = "pending" | "accepted" | "revoked" | "expired";

export function inviteState(
  invite: { acceptedAt: Date | null; revokedAt: Date | null; expiresAt: Date },
  now: Date,
): InviteState {
  if (invite.acceptedAt) return "accepted";
  if (invite.revokedAt) return "revoked";
  if (invite.expiresAt <= now) return "expired";
  return "pending";
}

/**
 * Why a role change isn't allowed, or null when it is. `nextRole` CUSTOMER
 * means removing someone from the team. Nobody changes their own role, and
 * the store always keeps at least one admin.
 */
export function roleChangeError(input: {
  actorId: string;
  targetId: string;
  currentRole: Role;
  nextRole: Role;
  adminCount: number;
}): string | null {
  if (input.actorId === input.targetId) {
    return "You can’t change your own role. Ask another admin.";
  }
  if (input.currentRole === "CUSTOMER") return "This person isn’t on the team.";
  if (input.currentRole === "ADMIN" && input.nextRole !== "ADMIN" && input.adminCount <= 1) {
    return "The store needs at least one admin. Make someone else an admin first.";
  }
  return null;
}
