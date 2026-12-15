import "server-only";

import { and, asc, count, desc, eq, ilike, isNotNull, or, type SQL } from "drizzle-orm";

import { db } from "@/db/client";
import { auditLogs } from "@/db/schema";

import { requirePermission } from "../guard";
import { AUDIT_ENTITIES, type AuditEntity } from "./entities";
import {
  likePattern,
  oneOf,
  param,
  parseTableQuery,
  type SearchParams,
  type TableQuery,
} from "../table/params";

export interface AuditQuery extends TableQuery<"created"> {
  entity: AuditEntity | undefined;
  actor: string | undefined;
}

export function parseAuditQuery(params: SearchParams): AuditQuery {
  const actor = param(params, "actor");
  return {
    ...parseTableQuery(params, { sorts: ["created"] as const, defaultSort: "created", defaultDir: "desc" }),
    entity: oneOf(params, "entity", AUDIT_ENTITIES),
    actor: actor && actor.length <= 254 ? actor : undefined,
  };
}

export interface AuditRow {
  id: string;
  createdAt: Date;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ipAddress: string | null;
}

function auditWhere(query: AuditQuery): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.entity) conditions.push(eq(auditLogs.entityType, query.entity));
  if (query.actor) conditions.push(eq(auditLogs.actorEmail, query.actor));
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(
      ilike(auditLogs.action, pattern),
      ilike(auditLogs.entityId, pattern),
      ilike(auditLogs.actorEmail, pattern),
    );
    if (match) conditions.push(match);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

const columns = {
  id: auditLogs.id,
  createdAt: auditLogs.createdAt,
  actorEmail: auditLogs.actorEmail,
  action: auditLogs.action,
  entityType: auditLogs.entityType,
  entityId: auditLogs.entityId,
  before: auditLogs.before,
  after: auditLogs.after,
  ipAddress: auditLogs.ipAddress,
};

export async function listAuditLog(query: AuditQuery): Promise<{ rows: AuditRow[]; total: number }> {
  await requirePermission("audit:read");
  const order = query.dir === "asc" ? asc(auditLogs.createdAt) : desc(auditLogs.createdAt);
  const [rows, [counted]] = await Promise.all([
    db
      .select(columns)
      .from(auditLogs)
      .where(auditWhere(query))
      .orderBy(order, desc(auditLogs.id))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db.select({ total: count() }).from(auditLogs).where(auditWhere(query)),
  ]);
  return { rows, total: counted?.total ?? 0 };
}

export async function exportAuditLog(query: AuditQuery): Promise<AuditRow[]> {
  await requirePermission("audit:read");
  const order = query.dir === "asc" ? asc(auditLogs.createdAt) : desc(auditLogs.createdAt);
  return db.select(columns).from(auditLogs).where(auditWhere(query)).orderBy(order).limit(10_000);
}

/** Everyone who appears in the log, for the "Who" filter. Emails are kept even after an account goes. */
export async function getAuditActors(): Promise<string[]> {
  await requirePermission("audit:read");
  const rows = await db
    .selectDistinct({ email: auditLogs.actorEmail })
    .from(auditLogs)
    .where(isNotNull(auditLogs.actorEmail))
    .orderBy(asc(auditLogs.actorEmail));
  return rows.map((row) => row.email);
}
