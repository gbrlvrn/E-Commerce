import "server-only";

import { and, gte, isNotNull, isNull, lt, or } from "drizzle-orm";

import { db } from "@/db/client";
import { sessions, staffInvitations, stockNotifications, verifications } from "@/db/schema";
import { MAX_NOTIFY_ATTEMPTS, notifyBackInStock } from "@/features/catalog/back-in-stock";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Dead invites stay visible on the Team page for a while so admins can see what happened, then go. */
export const INVITE_RETENTION_DAYS = 30;
/** Back-in-stock requests hold an email address; once handled they're kept briefly, then deleted. */
export const NOTIFICATION_RETENTION_DAYS = 90;

export interface HousekeepingReport {
  backInStock: { sent: number; failed: number };
  deleted: { sessions: number; verifications: number; invitations: number; stockNotifications: number };
}

/**
 * The daily job (vercel.json → /api/cron/daily). Each step is idempotent, so
 * a retried or doubled run does no harm.
 *
 * Accepted invitations, sign-in events and page-view events are kept: the
 * first are part of the team's history, the others feed "last seen" and the
 * analytics comparisons, and none of them hold more than an id and a time.
 */
export async function runDailyHousekeeping(now: Date): Promise<HousekeepingReport> {
  // Restocks email straight away; this catches sends that failed. Up to 5 batches a run.
  const backInStock = { sent: 0, failed: 0 };
  for (let batch = 0; batch < 5; batch += 1) {
    const outcome = await notifyBackInStock();
    backInStock.sent += outcome.sent;
    backInStock.failed += outcome.failed;
    if (outcome.sent + outcome.failed === 0) break;
  }

  const inviteCutoff = new Date(now.getTime() - INVITE_RETENTION_DAYS * DAY_MS);
  const notificationCutoff = new Date(now.getTime() - NOTIFICATION_RETENTION_DAYS * DAY_MS);

  const [expiredSessions, expiredVerifications, deadInvitations, handledNotifications] = await Promise.all([
    db.delete(sessions).where(lt(sessions.expiresAt, now)).returning({ id: sessions.id }),
    db.delete(verifications).where(lt(verifications.expiresAt, now)).returning({ id: verifications.id }),
    db
      .delete(staffInvitations)
      .where(
        and(
          // Never an accepted one: revoked, or expired unused, for a month.
          isNull(staffInvitations.acceptedAt),
          or(lt(staffInvitations.revokedAt, inviteCutoff), lt(staffInvitations.expiresAt, inviteCutoff)),
        ),
      )
      .returning({ id: staffInvitations.id }),
    db
      .delete(stockNotifications)
      .where(
        and(
          lt(stockNotifications.createdAt, notificationCutoff),
          or(isNotNull(stockNotifications.notifiedAt), gte(stockNotifications.attempts, MAX_NOTIFY_ATTEMPTS)),
        ),
      )
      .returning({ id: stockNotifications.id }),
  ]);

  return {
    backInStock,
    deleted: {
      sessions: expiredSessions.length,
      verifications: expiredVerifications.length,
      invitations: deadInvitations.length,
      stockNotifications: handledNotifications.length,
    },
  };
}
