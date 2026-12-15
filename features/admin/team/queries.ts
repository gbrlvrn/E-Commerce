import "server-only";

import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db/client";
import { staffInvitations, users } from "@/db/schema";

import { requirePermission } from "../guard";
import { inviteState, type InviteState, STAFF_ROLES, type StaffRole } from "./rules";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  joinedAt: Date;
  lastSeenAt: Date | null;
}

export interface PendingInvite {
  id: string;
  email: string;
  role: StaffRole;
  state: Exclude<InviteState, "accepted" | "revoked">;
  expiresAt: Date;
  invitedBy: string | null;
  createdAt: Date;
}

export async function getTeam(now: Date): Promise<{ members: TeamMember[]; invites: PendingInvite[] }> {
  await requirePermission("team:manage");
  const inviter = alias(users, "inviter");
  const [members, invites] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        joinedAt: users.createdAt,
        lastSeenAt: users.lastSeenAt,
      })
      .from(users)
      .where(and(inArray(users.role, [...STAFF_ROLES]), isNull(users.deletedAt)))
      .orderBy(asc(users.role), asc(users.name)),
    db
      .select({
        id: staffInvitations.id,
        email: staffInvitations.email,
        role: staffInvitations.role,
        expiresAt: staffInvitations.expiresAt,
        acceptedAt: staffInvitations.acceptedAt,
        revokedAt: staffInvitations.revokedAt,
        invitedBy: inviter.name,
        createdAt: staffInvitations.createdAt,
      })
      .from(staffInvitations)
      .leftJoin(inviter, eq(inviter.id, staffInvitations.invitedById))
      .where(and(isNull(staffInvitations.acceptedAt), isNull(staffInvitations.revokedAt)))
      .orderBy(desc(staffInvitations.createdAt))
      .limit(50),
  ]);

  return {
    // Admins first: the role enum sorts CUSTOMER, STAFF, ADMIN.
    members: members
      .filter((member): member is TeamMember => member.role === "STAFF" || member.role === "ADMIN")
      .toSorted((a, b) => (a.role === b.role ? 0 : a.role === "ADMIN" ? -1 : 1)),
    invites: invites.flatMap((invite) => {
      const state = inviteState(invite, now);
      if (state !== "pending" && state !== "expired") return [];
      if (invite.role !== "STAFF" && invite.role !== "ADMIN") return [];
      return [{ ...invite, role: invite.role, state }];
    }),
  };
}
