import { z } from "zod";

import type { InventoryReason } from "@/db/schema/enums";

/** Reasons staff can pick. Opening stock, orders and cancellations are recorded by the system. */
export const MANUAL_REASONS = ["RESTOCK", "RETURN", "DAMAGE", "CORRECTION"] as const;
export type ManualReason = (typeof MANUAL_REASONS)[number];

export const REASON_LABELS: Record<InventoryReason, string> = {
  INITIAL: "Opening stock",
  RESTOCK: "Restock",
  ORDER: "Order",
  CANCELLATION: "Cancelled order",
  RETURN: "Customer return",
  DAMAGE: "Damaged or lost",
  CORRECTION: "Count correction",
};

export const ADJUST_MODES = ["set", "add", "remove"] as const;
export type AdjustMode = (typeof ADJUST_MODES)[number];

export const MAX_STOCK = 100_000;

/** The stock after an adjustment; negative means the adjustment isn't possible. */
export function applyAdjustment(current: number, mode: AdjustMode, quantity: number): number {
  if (mode === "set") return quantity;
  return mode === "add" ? current + quantity : current - quantity;
}

const quantitySchema = z
  .string()
  .trim()
  .regex(/^\d+$/, "Enter a whole number of 0 or more.")
  .transform(Number)
  .pipe(
    z
      .number()
      .int()
      .max(MAX_STOCK, `Stock can’t be more than ${MAX_STOCK.toLocaleString("en")}.`),
  );

const noteSchema = z
  .string()
  .trim()
  .max(200, "Keep the note under 200 characters.")
  .transform((value) => value || null);

const reasonSchema = z.enum(MANUAL_REASONS, { error: "Choose a reason for the change." });

/** What the adjust form edits; also the core of both server schemas. */
export const adjustFormSchema = z
  .object({
    mode: z.enum(ADJUST_MODES),
    quantity: quantitySchema,
    reason: reasonSchema,
    note: noteSchema,
  })
  .refine((value) => value.mode === "set" || value.quantity > 0, {
    path: ["quantity"],
    message: "Enter how many to add or remove.",
  });

export type AdjustFormValues = z.input<typeof adjustFormSchema>;

export const adjustStockSchema = z.object({
  variantId: z.uuid(),
  /** The stock the person saw; if it changed meanwhile, the save stops instead of overwriting. */
  expectedStock: z.number().int().min(0),
  adjustment: adjustFormSchema,
});

export const bulkAdjustSchema = z.object({
  variantIds: z
    .array(z.uuid())
    .min(1, "Select at least one variant.")
    .max(100, "Adjust at most 100 variants at once."),
  adjustment: adjustFormSchema,
});

export const thresholdSchema = z.object({
  variantId: z.uuid(),
  threshold: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number of 0 or more.")
    .transform(Number)
    .pipe(z.number().int().max(10_000, "Keep the alert under 10,000.")),
});
