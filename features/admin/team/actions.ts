"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";

import { db } from "@/db/client";
import { staffInvitations, users } from "@/db/schema";
import { isRole } from "@/lib/auth/permissions";
import { auth } from "@/lib/auth/server";
import { getCurrentUser } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/send";
import { staffInviteEmail } from "@/lib/email/messages";
import { env } from "@/lib/env";
import { rateLimit, retryMessage } from "@/lib/rate-limit";
import { fail, ok, pathErrorsFrom, type Result } from "@/lib/result";
import { inviteSchema, type InviteValues, roleChangeSchema } from "@/lib/validations/settings";

import { recordAudit } from "../audit";
import { adminActor } from "../guard";
import {
  createInviteToken,
  hashInviteToken,
  inviteExpiry,
  inviteState,
  isInviteToken,
  ROLE_LABELS,
  roleChangeError,
  type StaffRole,
} from "./rules";

const expiryDate = new Intl.DateTimeFormat("en-PH", { dateStyle: "long", timeZone: "Asia/Manila" });

function refresh() {
  revalidatePath("/admin/settings/team");
}

/** Sends the invitation after the response; the link carries the only copy of the token. */
function sendInvite(input: {
  email: string;
  role: StaffRole;
  token: string;
  expiresAt: Date;
  inviterName: string;
}) {
  after(async () => {
    try {
      const message = await staffInviteEmail({
        inviterName: input.inviterName,
        roleLabel: ROLE_LABELS[input.role],
        email: input.email,
        url: `${env.NEXT_PUBLIC_SITE_URL}/invite/${input.token}`,
        expiresOn: expiryDate.format(input.expiresAt),
      });
      await sendEmail({ to: input.email, ...message });
    } catch (error) {
      console.error("[team] invitation email failed", error);
    }
  });
}

async function inviteLimit(userId: string): Promise<string | null> {
  const limit = await rateLimit("invite", userId);
  return limit.success ? null : retryMessage(limit.retryAfter);
}

export async function inviteStaff(values: InviteValues): Promise<Result<{ email: string }>> {
  const actor = await adminActor("team:manage");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = inviteSchema.safeParse(values);
  if (!parsed.success) return fail("Check the highlighted fields.", pathErrorsFrom(parsed.error.issues));
  const { email, role } = parsed.data;
  const limited = await inviteLimit(actor.user.id);
  if (limited) return fail(limited);

  type Outcome =
    | { kind: "field"; message: string }
    | { kind: "error"; message: string }
    | { kind: "created"; token: string; expiresAt: Date };
  const now = new Date();
  const outcome = await db.transaction(async (tx): Promise<Outcome> => {
    const [existing] = await tx
      .select({ role: users.role })
      .from(users)
      .where(and(sql`lower(${users.email}) = ${email}`, isNull(users.deletedAt)))
      .limit(1);
    if (existing && existing.role !== "CUSTOMER") {
      return { kind: "field", message: "This person is already on the team." };
    }
    const open = await tx
      .select({ id: staffInvitations.id, expiresAt: staffInvitations.expiresAt })
      .from(staffInvitations)
      .where(
        and(
          eq(staffInvitations.email, email),
          isNull(staffInvitations.acceptedAt),
          isNull(staffInvitations.revokedAt),
        ),
      )
      .for("update");
    if (open.some((invite) => invite.expiresAt > now)) {
      return {
        kind: "field",
        message: "An invitation to this address is already waiting. Resend it instead.",
      };
    }
    // Expired invitations to the same address are replaced by the new one.
    for (const invite of open) {
      await tx.update(staffInvitations).set({ revokedAt: now }).where(eq(staffInvitations.id, invite.id));
    }
    const { token, tokenHash } = createInviteToken();
    const expiresAt = inviteExpiry(now);
    const [created] = await tx
      .insert(staffInvitations)
      .values({ email, role, tokenHash, invitedById: actor.user.id, expiresAt })
      .returning({ id: staffInvitations.id });
    if (!created) return { kind: "error", message: "The invitation couldn’t be created." };
    await recordAudit(tx, actor.user, [
      {
        action: "invitation.created",
        entityType: "invitation",
        entityId: created.id,
        after: { email, role },
      },
    ]);
    return { kind: "created", token, expiresAt };
  });

  if (outcome.kind === "field") return fail("Check the highlighted fields.", { email: [outcome.message] });
  if (outcome.kind === "error") return fail(outcome.message);
  sendInvite({
    email,
    role,
    token: outcome.token,
    expiresAt: outcome.expiresAt,
    inviterName: actor.user.name,
  });
  refresh();
  return ok({ email });
}

const idSchema = z.object({ id: z.uuid() });

/** A fresh link and seven more days. The old link stops working. */
export async function resendInvite(input: { id: string }): Promise<Result<{ email: string }>> {
  const actor = await adminActor("team:manage");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return fail("Unknown invitation.");
  const limited = await inviteLimit(actor.user.id);
  if (limited) return fail(limited);

  const now = new Date();
  const outcome = await db.transaction(async (tx) => {
    const [invite] = await tx
      .select()
      .from(staffInvitations)
      .where(eq(staffInvitations.id, parsed.data.id))
      .for("update");
    if (!invite) return { error: "This invitation no longer exists." };
    const state = inviteState(invite, now);
    if (state === "accepted") return { error: "This invitation was already accepted." };
    if (state === "revoked") return { error: "This invitation was revoked. Send a new one." };
    if (invite.role !== "STAFF" && invite.role !== "ADMIN") return { error: "This invitation is invalid." };
    const { token, tokenHash } = createInviteToken();
    const expiresAt = inviteExpiry(now);
    await tx.update(staffInvitations).set({ tokenHash, expiresAt }).where(eq(staffInvitations.id, invite.id));
    await recordAudit(tx, actor.user, [
      {
        action: "invitation.resent",
        entityType: "invitation",
        entityId: invite.id,
        before: { email: invite.email, expiresAt: invite.expiresAt.toISOString() },
        after: { email: invite.email, expiresAt: expiresAt.toISOString() },
      },
    ]);
    return { email: invite.email, role: invite.role, token, expiresAt };
  });

  if ("error" in outcome) return fail(outcome.error ?? "The invitation couldn’t be resent.");
  sendInvite({ ...outcome, inviterName: actor.user.name });
  refresh();
  return ok({ email: outcome.email });
}

export async function revokeInvite(input: { id: string }): Promise<Result<{ email: string }>> {
  const actor = await adminActor("team:manage");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return fail("Unknown invitation.");

  const outcome = await db.transaction(async (tx) => {
    const [invite] = await tx
      .select()
      .from(staffInvitations)
      .where(eq(staffInvitations.id, parsed.data.id))
      .for("update");
    if (!invite || invite.acceptedAt || invite.revokedAt)
      return { error: "This invitation is no longer open." };
    await tx
      .update(staffInvitations)
      .set({ revokedAt: new Date() })
      .where(eq(staffInvitations.id, invite.id));
    await recordAudit(tx, actor.user, [
      {
        action: "invitation.revoked",
        entityType: "invitation",
        entityId: invite.id,
        before: { email: invite.email, role: invite.role },
      },
    ]);
    return { email: invite.email };
  });
  if ("error" in outcome) return fail(outcome.error ?? "The invitation couldn’t be revoked.");
  refresh();
  return ok({ email: outcome.email });
}

/**
 * Changes a team member's role, or removes them from the team (they keep a
 * customer account). Admin rows are locked first so two admins demoting each
 * other at once can't leave the store without one.
 */
async function setTeamRole(
  userId: string,
  nextRole: "STAFF" | "ADMIN" | "CUSTOMER",
): Promise<Result<{ name: string }>> {
  const actor = await adminActor("team:manage");
  if (actor.error !== undefined) return fail(actor.error);

  const outcome = await db.transaction(async (tx) => {
    const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "ADMIN")).for("update");
    const [target] = await tx
      .select({ id: users.id, name: users.name, email: users.email, role: users.role })
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .for("update");
    if (!target || !isRole(target.role)) return { error: "This person no longer has an account." };
    const problem = roleChangeError({
      actorId: actor.user.id,
      targetId: target.id,
      currentRole: target.role,
      nextRole,
      adminCount: admins.length,
    });
    if (problem) return { error: problem };
    if (target.role === nextRole) return { name: target.name };
    await tx.update(users).set({ role: nextRole }).where(eq(users.id, target.id));
    await recordAudit(tx, actor.user, [
      {
        action: nextRole === "CUSTOMER" ? "user.removed_from_team" : "user.role_changed",
        entityType: "user",
        entityId: target.id,
        before: { email: target.email, role: target.role },
        after: { email: target.email, role: nextRole },
      },
    ]);
    return { name: target.name };
  });

  if ("error" in outcome) return fail(outcome.error ?? "The role couldn’t be changed.");
  refresh();
  return ok({ name: outcome.name });
}

export async function changeStaffRole(input: {
  userId: string;
  role: StaffRole;
}): Promise<Result<{ name: string }>> {
  const parsed = roleChangeSchema.safeParse(input);
  if (!parsed.success) return fail("Choose Staff or Admin.");
  return setTeamRole(parsed.data.userId, parsed.data.role);
}

export async function removeFromTeam(input: { userId: string }): Promise<Result<{ name: string }>> {
  if (typeof input.userId !== "string" || input.userId.length === 0 || input.userId.length > 64) {
    return fail("Unknown team member.");
  }
  return setTeamRole(input.userId, "CUSTOMER");
}

/**
 * Joins the team from an invitation. The signed-in account's email must be
 * the invited one: the link alone isn't enough, so a forwarded email can't
 * be used by someone else.
 */
export async function acceptInvite(input: { token: string }): Promise<Result<{ role: StaffRole }>> {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to accept the invitation.");
  const limit = await rateLimit("account", user.id);
  if (!limit.success) return fail(retryMessage(limit.retryAfter));
  if (typeof input.token !== "string" || !isInviteToken(input.token))
    return fail("This invitation link isn’t valid.");

  const now = new Date();
  const outcome = await db.transaction(async (tx) => {
    const [invite] = await tx
      .select()
      .from(staffInvitations)
      .where(eq(staffInvitations.tokenHash, hashInviteToken(input.token)))
      .for("update");
    if (!invite) return { error: "This invitation link isn’t valid. Ask for a new one." };
    const state = inviteState(invite, now);
    if (state !== "pending") {
      return {
        error:
          state === "expired"
            ? "This invitation has expired. Ask an admin to resend it."
            : "This invitation is no longer open.",
      };
    }
    if (invite.email !== user.email.toLowerCase()) {
      return { error: `This invitation is for ${invite.email}. Sign in with that address to accept it.` };
    }
    if (invite.role !== "STAFF" && invite.role !== "ADMIN") return { error: "This invitation is invalid." };
    // Never a demotion: an admin who accepts a staff invite stays an admin.
    const role: StaffRole = user.role === "ADMIN" ? "ADMIN" : invite.role;
    await tx
      .update(users)
      // Opening the emailed link proves the address, so it counts as verified.
      .set({ role, emailVerified: true })
      .where(eq(users.id, user.id));
    await tx
      .update(staffInvitations)
      .set({ acceptedAt: now, acceptedById: user.id })
      .where(eq(staffInvitations.id, invite.id));
    await recordAudit(tx, user, [
      {
        action: "invitation.accepted",
        entityType: "invitation",
        entityId: invite.id,
        before: { email: user.email, role: user.role },
        after: { email: user.email, role },
      },
    ]);
    return { role };
  });

  if ("error" in outcome) return fail(outcome.error ?? "The invitation couldn’t be accepted.");
  // Rewrite the signed session cache with the new role, so the /admin gate in
  // proxy.ts lets them in now rather than when the cache runs out.
  await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  return ok({ role: outcome.role });
}
