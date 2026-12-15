"use server";

import { and, count, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/client";
import { savedViews } from "@/db/schema";
import { fail, ok, type Result } from "@/lib/result";

import { adminActor } from "../guard";
import { getSavedViews } from "./view-queries";
import { MAX_SAVED_VIEWS, type SavedView, TABLE_KEYS, viewQuery } from "./views";

const saveSchema = z.object({
  tableKey: z.enum(TABLE_KEYS),
  name: z
    .string()
    .trim()
    .transform((value) => value.replace(/\s+/g, " "))
    .pipe(z.string().min(1, "Give the view a name.").max(40, "Keep the name under 40 characters.")),
  query: z.string().max(1000),
});

/** Saves (or overwrites, by name) the current filters as a personal view. Views are per person, so not audited. */
export async function saveView(input: z.input<typeof saveSchema>): Promise<Result<SavedView[], "name">> {
  const actor = await adminActor("admin:access");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Check the view name.", { name: parsed.error.issues.map((issue) => issue.message) });
  }
  const { tableKey, name } = parsed.data;
  const userId = actor.user.id;

  const [counted] = await db
    .select({ total: count() })
    .from(savedViews)
    .where(and(eq(savedViews.userId, userId), eq(savedViews.tableKey, tableKey)));
  const existing = await db
    .select({ id: savedViews.id })
    .from(savedViews)
    .where(and(eq(savedViews.userId, userId), eq(savedViews.tableKey, tableKey), eq(savedViews.name, name)));
  if (existing.length === 0 && (counted?.total ?? 0) >= MAX_SAVED_VIEWS) {
    return fail(`You can keep up to ${MAX_SAVED_VIEWS} views per table. Delete one first.`);
  }

  await db
    .insert(savedViews)
    .values({ userId, tableKey, name, query: viewQuery(parsed.data.query) })
    .onConflictDoUpdate({
      target: [savedViews.userId, savedViews.tableKey, savedViews.name],
      set: { query: viewQuery(parsed.data.query) },
    });
  return ok(await getSavedViews(userId, tableKey));
}

export async function deleteView(input: { tableKey: string; id: string }): Promise<Result<SavedView[]>> {
  const actor = await adminActor("admin:access");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = z.object({ tableKey: z.enum(TABLE_KEYS), id: z.uuid() }).safeParse(input);
  if (!parsed.success) return fail("That view no longer exists.");
  await db
    .delete(savedViews)
    .where(and(eq(savedViews.id, parsed.data.id), eq(savedViews.userId, actor.user.id)));
  return ok(await getSavedViews(actor.user.id, parsed.data.tableKey));
}
