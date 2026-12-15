import { z } from "zod";

import { emailSchema, honeypotSchema } from "./common";

/** "Email me when it's back" on a sold-out variant. */
export const stockNotificationSchema = z.object({
  variantId: z.uuid({ error: "Choose an option first" }),
  email: emailSchema,
  website: honeypotSchema,
});

export const newsletterSchema = z.object({
  email: emailSchema,
  website: honeypotSchema,
});

/** Search box input. Short queries return nothing rather than everything. */
export const searchQuerySchema = z.string().trim().max(100).catch("");

export type StockNotificationInput = z.input<typeof stockNotificationSchema>;
export type NewsletterInput = z.input<typeof newsletterSchema>;
