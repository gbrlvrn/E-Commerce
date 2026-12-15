import "server-only";

import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db/client";
import { staffInvitations, users } from "@/db/schema";

import { hashInviteToken, inviteState, type InviteState, isInviteToken, type StaffRole } from "./rules";

export interface InviteSummary {
  email: string;
  role: StaffRole;
  state: InviteState;
  inviterName: string | null;
  expiresAt: Date;
}

/** Public: whoever holds the link may see who it's for. Nothing else about the store is exposed. */
export async function findInvite(token: string, now: Date): Promise<InviteSummary | null> {
  if (!isInviteToken(token)) return null;
  const inviter = alias(users, "inviter");
  const [invite] = await db
    .select({
      email: staffInvitations.email,
      role: staffInvitations.role,
      acceptedAt: staffInvitations.acceptedAt,
      revokedAt: staffInvitations.revokedAt,
      expiresAt: staffInvitations.expiresAt,
      inviterName: inviter.name,
    })
    .from(staffInvitations)
    .leftJoin(inviter, eq(inviter.id, staffInvitations.invitedById))
    .where(eq(staffInvitations.tokenHash, hashInviteToken(token)))
    .limit(1);
  if (!invite || (invite.role !== "STAFF" && invite.role !== "ADMIN")) return null;
  return {
    email: invite.email,
    role: invite.role,
    state: inviteState(invite, now),
    inviterName: invite.inviterName,
    expiresAt: invite.expiresAt,
  };
}
