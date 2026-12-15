"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db/client";
import { collections, discounts, products } from "@/db/schema";
import { fail, ok, pathErrorsFrom, type Result } from "@/lib/result";
import {
  discountFormSchema,
  type DiscountFormValues,
  discountStatusChangeSchema,
} from "@/lib/validations/discount";

import { auditDiff, recordAudit } from "../audit";
import { adminActor } from "../guard";
import { codeInUse } from "./queries";

type Discount = typeof discounts.$inferSelect;

/** The fields the audit log compares. */
function auditShape(discount: Omit<Discount, "id" | "createdAt" | "updatedAt" | "usageCount">) {
  return {
    code: discount.code,
    description: discount.description,
    type: discount.type,
    value: discount.value,
    scope: discount.scope,
    collectionId: discount.collectionId,
    productId: discount.productId,
    minSubtotalCents: discount.minSubtotalCents,
    startsAt: discount.startsAt?.toISOString() ?? null,
    endsAt: discount.endsAt?.toISOString() ?? null,
    usageLimit: discount.usageLimit,
    perCustomerLimit: discount.perCustomerLimit,
    active: discount.active,
  };
}

function refresh(id?: string) {
  revalidatePath("/admin/discounts");
  if (id) revalidatePath(`/admin/discounts/${id}`);
}

export async function saveDiscount(values: DiscountFormValues, id?: string): Promise<Result<{ id: string }>> {
  const actor = await adminActor("discounts:write");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = discountFormSchema.safeParse(values);
  if (!parsed.success) return fail("Check the highlighted fields.", pathErrorsFrom(parsed.error.issues));
  const input = parsed.data;

  if (await codeInUse(input.code, id)) {
    return fail("Check the highlighted fields.", { code: ["Another discount already uses this code."] });
  }
  if (input.collectionId) {
    const [found] = await db
      .select({ id: collections.id })
      .from(collections)
      .where(eq(collections.id, input.collectionId));
    if (!found)
      return fail("Check the highlighted fields.", { collectionId: ["That collection no longer exists."] });
  }
  if (input.productId) {
    const [found] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, input.productId));
    if (!found)
      return fail("Check the highlighted fields.", { productId: ["That product no longer exists."] });
  }

  const outcome = await db.transaction(async (tx) => {
    if (!id) {
      const [created] = await tx.insert(discounts).values(input).returning();
      if (!created) return { error: "The discount couldn’t be created." };
      await recordAudit(tx, actor.user, [
        {
          action: "discount.created",
          entityType: "discount",
          entityId: created.id,
          after: auditShape(created),
        },
      ]);
      return { id: created.id };
    }

    const [current] = await tx.select().from(discounts).where(eq(discounts.id, id)).for("update");
    if (!current) return { error: "This discount no longer exists." };
    // Orders keep the code as text, so a used code stays fixed to keep their history readable.
    if (current.usageCount > 0 && current.code !== input.code) {
      return {
        error: "Check the highlighted fields.",
        fieldErrors: {
          code: ["This code has been used, so it can’t be renamed. Create a new discount instead."],
        },
      };
    }
    if (input.usageLimit !== null && input.usageLimit < current.usageCount) {
      return {
        error: "Check the highlighted fields.",
        fieldErrors: { usageLimit: [`It has already been used ${current.usageCount} times.`] },
      };
    }
    const [updated] = await tx.update(discounts).set(input).where(eq(discounts.id, id)).returning();
    if (!updated) return { error: "This discount no longer exists." };
    const diff = auditDiff(auditShape(current), auditShape(updated));
    if (diff) {
      await recordAudit(tx, actor.user, [
        {
          action: "discount.updated",
          entityType: "discount",
          entityId: updated.id,
          before: { code: updated.code, ...diff.before },
          after: { code: updated.code, ...diff.after },
        },
      ]);
    }
    return { id: updated.id };
  });

  if (outcome.error !== undefined)
    return fail(outcome.error, "fieldErrors" in outcome ? outcome.fieldErrors : undefined);
  refresh(outcome.id);
  return ok({ id: outcome.id });
}

/** Switches discounts on or off in bulk. */
export async function setDiscountsActive(input: {
  ids: string[];
  active: boolean;
}): Promise<Result<{ changed: number }>> {
  const actor = await adminActor("discounts:write");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = discountStatusChangeSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Select at least one discount.");
  const { ids, active } = parsed.data;

  const changed = await db.transaction(async (tx) => {
    const rows = await tx.select().from(discounts).where(inArray(discounts.id, ids)).for("update");
    const toChange = rows.filter((row) => row.active !== active);
    if (toChange.length === 0) return 0;
    await tx
      .update(discounts)
      .set({ active })
      .where(
        inArray(
          discounts.id,
          toChange.map((row) => row.id),
        ),
      );
    await recordAudit(
      tx,
      actor.user,
      toChange.map((row) => ({
        action: active ? "discount.activated" : "discount.deactivated",
        entityType: "discount" as const,
        entityId: row.id,
        before: { code: row.code, active: row.active },
        after: { code: row.code, active },
      })),
    );
    return toChange.length;
  });
  refresh();
  return ok({ changed });
}

/** Deletes a discount nobody has used. Used ones are switched off instead, to keep order history. */
export async function deleteDiscount(input: { id: string }): Promise<Result<null>> {
  const actor = await adminActor("discounts:write");
  if (actor.error !== undefined) return fail(actor.error);
  if (typeof input.id !== "string" || !/^[0-9a-f-]{36}$/i.test(input.id)) return fail("Unknown discount.");

  const outcome = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(discounts).where(eq(discounts.id, input.id)).for("update");
    if (!current) return { error: "This discount was already deleted." };
    if (current.usageCount > 0)
      return { error: "This code has been used. Switch it off instead of deleting it." };
    await tx.delete(discounts).where(eq(discounts.id, current.id));
    await recordAudit(tx, actor.user, [
      {
        action: "discount.deleted",
        entityType: "discount",
        entityId: current.id,
        before: auditShape(current),
      },
    ]);
    return {};
  });
  if (outcome.error !== undefined) return fail(outcome.error);
  refresh();
  return ok(null);
}
