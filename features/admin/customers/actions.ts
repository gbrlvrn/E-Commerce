"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { db } from "@/db/client";
import { customerNotes, customerTags, users } from "@/db/schema";
import { env } from "@/lib/env";
import { staffMentionEmail } from "@/lib/email/messages";
import { sendEmail } from "@/lib/email/send";
import { fail, fieldErrorsFrom, ok, type Result } from "@/lib/result";
import {
  customerNoteSchema,
  MAX_TAGS_PER_CUSTOMER,
  mentionedStaff,
  tagChangeSchema,
} from "@/lib/validations/customer";

import { recordAudit } from "../audit";
import { adminActor } from "../guard";

function refresh(customerIds: string[]) {
  revalidatePath("/admin/customers");
  for (const id of customerIds) revalidatePath(`/admin/customers/${id}`);
}

/** Only live customer accounts: staff and deleted accounts aren't CRM records. */
async function existingCustomers(ids: string[]) {
  return db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(and(inArray(users.id, ids), eq(users.role, "CUSTOMER"), isNull(users.deletedAt)));
}

/** Adds a tag to one or many customers. Reuses an existing tag's spelling ("vip" → "VIP"). */
export async function addCustomerTag(input: {
  customerIds: string[];
  tag: string;
}): Promise<Result<{ tag: string; added: number }, "tag">> {
  const actor = await adminActor("customers:write");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = tagChangeSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      parsed.error.issues[0]?.message ?? "Check the tag.",
      fieldErrorsFrom(parsed.error.issues, ["tag"]),
    );
  }
  const customers = await existingCustomers(parsed.data.customerIds);
  if (customers.length === 0) return fail("Those customers no longer exist.");

  const [existing] = await db
    .select({ tag: customerTags.tag })
    .from(customerTags)
    .where(sql`lower(${customerTags.tag}) = lower(${parsed.data.tag})`)
    .limit(1);
  const tag = existing?.tag ?? parsed.data.tag;

  const added = await db.transaction(async (tx) => {
    const ids = customers.map((customer) => customer.id);
    const counts = await tx
      .select({ customerId: customerTags.customerId, tags: sql<number>`count(*)::int` })
      .from(customerTags)
      .where(inArray(customerTags.customerId, ids))
      .groupBy(customerTags.customerId);
    const full = new Set(
      counts.filter((row) => row.tags >= MAX_TAGS_PER_CUSTOMER).map((row) => row.customerId),
    );
    const eligible = ids.filter((id) => !full.has(id));
    if (eligible.length === 0) return 0;
    const inserted = await tx
      .insert(customerTags)
      .values(eligible.map((customerId) => ({ customerId, tag, createdById: actor.user.id })))
      .onConflictDoNothing()
      .returning({ customerId: customerTags.customerId });
    await recordAudit(
      tx,
      actor.user,
      inserted.map((row) => ({
        action: "customer.tag_added",
        entityType: "customer" as const,
        entityId: row.customerId,
        after: { tag },
      })),
    );
    return inserted.length;
  });

  if (added === 0 && parsed.data.customerIds.length === 1) {
    return fail(`Already tagged ${tag}, or at the limit of ${MAX_TAGS_PER_CUSTOMER} tags.`, {
      tag: [`Already tagged ${tag}, or at the limit of ${MAX_TAGS_PER_CUSTOMER} tags.`],
    });
  }
  refresh(customers.map((customer) => customer.id));
  return ok({ tag, added });
}

export async function removeCustomerTag(input: {
  customerIds: string[];
  tag: string;
}): Promise<Result<{ tag: string; removed: number }>> {
  const actor = await adminActor("customers:write");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = tagChangeSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the tag.");
  const { customerIds, tag } = parsed.data;

  const removed = await db.transaction(async (tx) => {
    const deleted = await tx
      .delete(customerTags)
      .where(
        and(inArray(customerTags.customerId, customerIds), sql`lower(${customerTags.tag}) = lower(${tag})`),
      )
      .returning({ customerId: customerTags.customerId, tag: customerTags.tag });
    await recordAudit(
      tx,
      actor.user,
      deleted.map((row) => ({
        action: "customer.tag_removed",
        entityType: "customer" as const,
        entityId: row.customerId,
        before: { tag: row.tag },
      })),
    );
    return { count: deleted.length, tag: deleted[0]?.tag ?? tag };
  });
  refresh(customerIds);
  return ok({ tag: removed.tag, removed: removed.count });
}

/** Adds an internal note; anyone @mentioned by full name gets an email. */
export async function addCustomerNote(input: {
  customerId: string;
  body: string;
}): Promise<Result<{ mentioned: string[] }, "body">> {
  const actor = await adminActor("customers:write");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = customerNoteSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Check the note.", fieldErrorsFrom(parsed.error.issues, ["body"]));
  }
  const { customerId, body } = parsed.data;
  const [customer] = await existingCustomers([customerId]);
  if (!customer) return fail("This customer no longer exists.");

  const staff = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(and(inArray(users.role, ["STAFF", "ADMIN"]), isNull(users.deletedAt)));
  const mentioned = mentionedStaff(body, staff);

  await db.transaction(async (tx) => {
    const [note] = await tx
      .insert(customerNotes)
      .values({ customerId, authorId: actor.user.id, body, mentions: mentioned.map((member) => member.id) })
      .returning({ id: customerNotes.id });
    await recordAudit(tx, actor.user, [
      {
        action: "customer.note_added",
        entityType: "customer",
        entityId: customerId,
        after: { noteId: note?.id, mentions: mentioned.map((member) => member.email) },
      },
    ]);
  });

  const recipients = mentioned.filter((member) => member.id !== actor.user.id);
  if (recipients.length > 0) {
    const authorName = actor.user.name;
    after(async () => {
      for (const member of recipients) {
        const message = await staffMentionEmail({
          recipientName: member.name,
          authorName,
          customerName: customer.name,
          note: body,
          url: `${env.NEXT_PUBLIC_SITE_URL}/admin/customers/${customerId}`,
        });
        await sendEmail({ to: member.email, ...message });
      }
    });
  }
  refresh([customerId]);
  return ok({ mentioned: mentioned.map((member) => member.name) });
}

/** Authors can delete their own notes; admins can delete any. */
export async function deleteCustomerNote(input: { noteId: string }): Promise<Result<null>> {
  const actor = await adminActor("customers:write");
  if (actor.error !== undefined) return fail(actor.error);
  if (typeof input.noteId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.noteId))
    return fail("Unknown note.");

  const outcome = await db.transaction(async (tx) => {
    const [note] = await tx
      .select()
      .from(customerNotes)
      .where(eq(customerNotes.id, input.noteId))
      .for("update");
    if (!note) return { error: "This note was already deleted." };
    if (note.authorId !== actor.user.id && actor.user.role !== "ADMIN") {
      return { error: "Only the author or an admin can delete this note." };
    }
    await tx.delete(customerNotes).where(eq(customerNotes.id, note.id));
    await recordAudit(tx, actor.user, [
      {
        action: "customer.note_deleted",
        entityType: "customer",
        entityId: note.customerId,
        before: { noteId: note.id, body: note.body },
      },
    ]);
    return { customerId: note.customerId };
  });
  if (outcome.error !== undefined) return fail(outcome.error);
  refresh([outcome.customerId]);
  return ok(null);
}
