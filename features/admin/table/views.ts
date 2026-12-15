/** Tables that support saved views. A plain module so client components can import it. */
export const TABLE_KEYS = [
  "orders",
  "products",
  "inventory",
  "ledger",
  "customers",
  "discounts",
  "reviews",
  "audit",
] as const;
export type TableKey = (typeof TABLE_KEYS)[number];

export interface SavedView {
  id: string;
  name: string;
  query: string;
}

export const MAX_SAVED_VIEWS = 20;

/** Strips page (a view is a lens, not a position) and anything that isn't a plain query string. */
export function viewQuery(search: string): string {
  const params = new URLSearchParams(search);
  params.delete("page");
  params.sort();
  return params.toString();
}
