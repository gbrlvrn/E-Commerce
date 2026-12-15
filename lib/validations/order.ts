import { z } from "zod";

import { ORDER_STATUSES } from "@/components/ui/badge";
import { CARRIERS } from "@/features/admin/orders/workflow";

const orderNumberSchema = z.string().regex(/^NC-\d{1,8}$/, "Unknown order.");

export const trackingSchema = z.object({
  carrier: z.enum(CARRIERS, "Choose a carrier."),
  // Pasted numbers often carry spaces ("JT 4829 1173"): drop them before checking.
  trackingNumber: z
    .string()
    .transform((value) => value.replace(/\s+/g, "").toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9-]{6,30}$/, "Tracking numbers are 6 to 30 letters, digits or dashes.")),
});
export type TrackingValues = z.input<typeof trackingSchema>;

export const statusChangeSchema = z.object({
  number: orderNumberSchema,
  to: z.enum(ORDER_STATUSES),
  /** For cancellations: put the items back in stock (the default). */
  restock: z.boolean().default(true),
});

export const orderNoteSchema = z.object({
  number: orderNumberSchema,
  body: z.string().trim().min(1, "Write a note first.").max(2000, "Keep notes under 2,000 characters."),
});
export type OrderNoteValues = z.input<typeof orderNoteSchema>;

export const refundSchema = z.object({
  number: orderNumberSchema,
  reason: z
    .string()
    .trim()
    .min(3, "Say why, in a few words. Only staff see this.")
    .max(200, "Keep the reason under 200 characters."),
  restock: z.boolean(),
});
export type RefundValues = z.input<typeof refundSchema>;

export const orderNumberParam = orderNumberSchema;
