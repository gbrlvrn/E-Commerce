import type { addresses } from "@/db/schema";

/** Shared by the address book UI and its Server Actions. */
export const MAX_ADDRESSES = 10;

export type SavedAddress = typeof addresses.$inferSelect;
