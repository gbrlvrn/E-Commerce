"use server";

import { and, asc, count, eq, ne } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/client";
import { addresses } from "@/db/schema";
import { fail, ok, type Result } from "@/lib/result";
import { type AddressInput, addressSchema } from "@/lib/validations/address";

import { accountActor } from "./guard";
import { MAX_ADDRESSES, type SavedAddress } from "./limits";
import { getAddresses } from "./queries";

/**
 * Address book mutations. Every query is scoped to the signed-in customer in
 * its WHERE clause, so an id from someone else's account matches nothing.
 * Each returns the whole updated list for the page to show.
 */

type AddressField = keyof AddressInput;
const idSchema = z.uuid();

export async function saveAddress(
  input: AddressInput & { id?: string },
): Promise<Result<SavedAddress[], AddressField>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  const { user } = actor;

  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<AddressField, string[]>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as AddressField;
      (fieldErrors[field] ??= []).push(issue.message);
    }
    return fail("Check the highlighted fields.", fieldErrors);
  }
  const { isDefault, label, line2, ...values } = parsed.data;
  const row = { ...values, label: label || null, line2: line2 || null };

  if (input.id !== undefined && !idSchema.safeParse(input.id).success)
    return fail("We couldn’t find that address.");

  const result = await db.transaction(async (tx) => {
    const [{ total } = { total: 0 }] = await tx
      .select({ total: count() })
      .from(addresses)
      .where(eq(addresses.userId, user.id));
    // The first address is always the default. Unticking the default does nothing:
    // choosing another address as default is how it moves.
    const makeDefault = isDefault === true || total === 0;

    let id = input.id;
    if (id) {
      const [updated] = await tx
        .update(addresses)
        .set({ ...row, updatedAt: new Date() })
        .where(and(eq(addresses.id, id), eq(addresses.userId, user.id)))
        .returning({ id: addresses.id });
      if (!updated) return "missing" as const;
    } else {
      if (total >= MAX_ADDRESSES) return "full" as const;
      const [created] = await tx
        .insert(addresses)
        .values({ ...row, userId: user.id, isDefault: false })
        .returning({ id: addresses.id });
      id = created?.id;
    }
    if (id && makeDefault) await makeOnlyDefault(tx, user.id, id);
    return "ok" as const;
  });

  if (result === "missing") return fail("We couldn’t find that address. It may have been deleted.");
  if (result === "full")
    return fail(`You can save up to ${MAX_ADDRESSES} addresses. Delete one to add another.`);
  return ok(await getAddresses(user));
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function makeOnlyDefault(tx: Tx, userId: string, id: string) {
  await tx
    .update(addresses)
    .set({ isDefault: false })
    .where(and(eq(addresses.userId, userId), ne(addresses.id, id)));
  await tx
    .update(addresses)
    .set({ isDefault: true })
    .where(and(eq(addresses.userId, userId), eq(addresses.id, id)));
}

export async function setDefaultAddress(id: string): Promise<Result<SavedAddress[]>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  if (!idSchema.safeParse(id).success) return fail("We couldn’t find that address.");

  const found = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ id: addresses.id })
      .from(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, actor.user.id)))
      .for("update");
    if (!row) return false;
    await makeOnlyDefault(tx, actor.user.id, id);
    return true;
  });
  if (!found) return fail("We couldn’t find that address. It may have been deleted.");
  return ok(await getAddresses(actor.user));
}

export async function deleteAddress(id: string): Promise<Result<SavedAddress[]>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  if (!idSchema.safeParse(id).success) return fail("We couldn’t find that address.");

  await db.transaction(async (tx) => {
    const [removed] = await tx
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, actor.user.id)))
      .returning({ isDefault: addresses.isDefault });
    if (!removed?.isDefault) return;
    // Deleting the default promotes the oldest remaining address.
    const [next] = await tx
      .select({ id: addresses.id })
      .from(addresses)
      .where(eq(addresses.userId, actor.user.id))
      .orderBy(asc(addresses.createdAt))
      .limit(1);
    if (next) await makeOnlyDefault(tx, actor.user.id, next.id);
  });
  return ok(await getAddresses(actor.user));
}
