import { z } from "zod";

import { STAFF_ROLES } from "@/features/admin/team/rules";

import { moneySchema } from "./product";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter an email address like name@example.com.").max(254, "That email address is too long."));

export const storeSettingsSchema = z.object({
  supportEmail: email,
  flatShipping: moneySchema.pipe(
    z.number().int().min(0).max(1_000_000, "Keep the shipping fee under ₱10,000."),
  ),
  freeShippingThreshold: moneySchema.pipe(z.number().int().min(0)),
  vipLifetimeValue: moneySchema.pipe(z.number().int().positive("The VIP threshold must be more than ₱0.")),
  atRiskDays: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number of days.")
    .transform(Number)
    .pipe(z.number().int().min(14, "Use at least 14 days.").max(730, "Use at most 730 days.")),
});

export type StoreSettingsValues = z.input<typeof storeSettingsSchema>;

export const inviteSchema = z.object({ email, role: z.enum(STAFF_ROLES) });
export type InviteValues = z.input<typeof inviteSchema>;

export const roleChangeSchema = z.object({ userId: z.string().min(1).max(64), role: z.enum(STAFF_ROLES) });
