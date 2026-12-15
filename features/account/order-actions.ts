"use server";

import { z } from "zod";

import { fail, ok, type Result } from "@/lib/result";

import { currentLines, loadPurchasable, readCart, saveCart } from "../cart/server";
import type { CartView } from "../cart/types";
import { accountActor } from "./guard";
import { getOrderDetail } from "./queries";
import { planReorder } from "./reorder";

const orderNumberSchema = z.string().regex(/^NC-\d{1,8}$/);

export interface ReorderResult {
  cart: CartView;
  added: number;
  notes: string[];
}

/** Adds a past order's items to the cart at today's prices and stock. */
export async function reorder(number: string): Promise<Result<ReorderResult>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);

  const parsed = orderNumberSchema.safeParse(number);
  if (!parsed.success) return fail("We couldn’t find that order.");
  // Scoped to this customer: another customer's order number finds nothing.
  const order = await getOrderDetail(actor.user, parsed.data);
  if (!order) return fail("We couldn’t find that order.");

  const variantIds = order.items.flatMap((item) => (item.variantId ? [item.variantId] : []));
  const purchasable = await loadPurchasable(variantIds);
  const stored = await readCart();
  const plan = planReorder(order.items, purchasable, currentLines(stored));
  if (plan.added === 0) {
    return fail(
      plan.notes.length === 1 ? (plan.notes[0] ?? "") : "None of these pieces can be added right now.",
    );
  }

  const cart = await saveCart(stored, plan.lines, stored.discountCode);
  return ok({ cart, added: plan.added, notes: plan.notes });
}
