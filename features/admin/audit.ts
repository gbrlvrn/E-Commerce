import "server-only";

import { headers } from "next/headers";

import type { Database, Transaction } from "@/db/client";
import { auditLogs } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth/session";
import { clientIp } from "@/lib/rate-limit";

export { auditDiff } from "./diff";

export interface AuditEntry {
  /** Verb-like and stable, e.g. "order.status_changed", "product.updated". */
  action: string;
  entityType:
    | "order"
    | "product"
    | "variant"
    | "inventory"
    | "saved_view"
    | "media"
    | "customer"
    | "discount"
    | "review"
    | "settings"
    | "user"
    | "invitation";
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/**
 * Records an admin mutation. Pass the transaction the change ran in so the log
 * entry commits or rolls back with it.
 */
export async function recordAudit(
  executor: Database | Transaction,
  actor: CurrentUser,
  entries: AuditEntry[],
) {
  if (entries.length === 0) return;
  const ipAddress = clientIp(await headers());
  await executor.insert(auditLogs).values(
    entries.map((entry) => ({
      actorId: actor.id,
      actorEmail: actor.email,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      before: entry.before ?? null,
      after: entry.after ?? null,
      ipAddress: ipAddress === "unknown" ? null : ipAddress,
    })),
  );
}
