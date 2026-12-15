/**
 * The cart as the browser sees it: priced on the server from the database on
 * every read. Nothing here is trusted on the way back; actions take variant
 * ids and quantities only.
 */
import type { VariantOptions } from "@/db/schema/catalog";

import type { CartTotals, ShippingRules } from "./pricing";

export interface CartLine {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  variantTitle: string;
  options: VariantOptions;
  image: { url: string; alt: string; blurDataUrl: string | null } | null;
  unitPriceCents: number;
  compareAtCents: number | null;
  quantity: number;
  /** Units in stock right now: the most the stepper allows. */
  stock: number;
  lineTotalCents: number;
}

export interface CartNotice {
  variantId: string;
  message: string;
}

export interface AppliedDiscount {
  code: string;
  description: string;
  amountCents: number;
}

export interface CartView {
  lines: CartLine[];
  totals: CartTotals;
  discount: AppliedDiscount | null;
  /** Why a saved code no longer applies (expired, minimum not met). The code stays saved. */
  discountError: string | null;
  /** Lines whose quantity was lowered or removed because stock changed. */
  notices: CartNotice[];
  shipping: ShippingRules;
  /** A signed-in customer still has a guest cart from before signing in; the client merges it. */
  guestCartPending: boolean;
}
