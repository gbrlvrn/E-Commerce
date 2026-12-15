import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db/client";
import { savedViews } from "@/db/schema";

import type { SavedView, TableKey } from "./views";

export async function getSavedViews(userId: string, tableKey: TableKey): Promise<SavedView[]> {
  return db
    .select({ id: savedViews.id, name: savedViews.name, query: savedViews.query })
    .from(savedViews)
    .where(and(eq(savedViews.userId, userId), eq(savedViews.tableKey, tableKey)))
    .orderBy(asc(savedViews.name));
}
