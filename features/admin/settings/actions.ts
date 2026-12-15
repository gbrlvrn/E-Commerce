"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { db } from "@/db/client";
import { storeSettings } from "@/db/schema";
import { storeTags } from "@/features/cart/server";
import { fail, ok, pathErrorsFrom, type Result } from "@/lib/result";
import { storeSettingsSchema, type StoreSettingsValues } from "@/lib/validations/settings";

import { auditDiff, recordAudit } from "../audit";
import { adminActor } from "../guard";
import { getStoreSettings } from "./queries";

export async function saveStoreSettings(values: StoreSettingsValues): Promise<Result<null>> {
  const actor = await adminActor("settings:manage");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = storeSettingsSchema.safeParse(values);
  if (!parsed.success) return fail("Check the highlighted fields.", pathErrorsFrom(parsed.error.issues));
  const input = parsed.data;

  const current = await getStoreSettings();
  const next = {
    supportEmail: input.supportEmail,
    flatShippingCents: input.flatShipping,
    freeShippingThresholdCents: input.freeShippingThreshold,
    vipLifetimeValueCents: input.vipLifetimeValue,
    atRiskDays: input.atRiskDays,
  };
  const diff = auditDiff(
    {
      supportEmail: current.supportEmail,
      flatShippingCents: current.flatShippingCents,
      freeShippingThresholdCents: current.freeShippingThresholdCents,
      vipLifetimeValueCents: current.vipLifetimeValueCents,
      atRiskDays: current.atRiskDays,
    },
    next,
  );
  if (!diff) return ok(null);

  await db.transaction(async (tx) => {
    await tx
      .insert(storeSettings)
      .values({ id: 1, storeName: current.storeName, currency: current.currency, ...next })
      .onConflictDoUpdate({ target: storeSettings.id, set: { ...next, updatedAt: new Date() } });
    await recordAudit(tx, actor.user, [
      { action: "settings.updated", entityType: "settings", entityId: "store", ...diff },
    ]);
  });

  // Shipping is charged from these rules, so no request may see the old ones.
  revalidateTag(storeTags.settings, { expire: 0 });
  revalidatePath("/admin/settings");
  return ok(null);
}
