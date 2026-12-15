import "server-only";

import { db } from "@/db/client";
import { storeSettings } from "@/db/schema";
import { site } from "@/lib/site";

export type StoreSettings = Omit<typeof storeSettings.$inferSelect, "id">;

/** Used when the settings row is missing (a fresh database before the seed). */
const defaults: StoreSettings = {
  storeName: site.name,
  supportEmail: site.email,
  currency: "PHP",
  freeShippingThresholdCents: site.freeShippingThresholdCents,
  flatShippingCents: site.flatShippingCents,
  vipLifetimeValueCents: 2_000_000,
  atRiskDays: 90,
  updatedAt: new Date(0),
};

/** The single store_settings row. Admin pages are dynamic, so this reads fresh every time. */
export async function getStoreSettings(): Promise<StoreSettings> {
  const [row] = await db.select().from(storeSettings).limit(1);
  if (!row) return defaults;
  const { id: _id, ...settings } = row;
  return settings;
}
