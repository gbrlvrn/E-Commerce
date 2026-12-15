import { z } from "zod";

import { emailSchema, honeypotSchema, nameSchema } from "./common";
import { contactTopics } from "./contact";

/**
 * The storefront contact form (/contact). Shares its topics with the
 * styleguide's form specimen in ./contact; adds an optional order number and
 * uses the honeypot field name the other storefront forms use.
 */
export { contactTopics };

export const contactMessageSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  topic: z.enum(["order", "product", "wholesale", "other"], { error: "Choose what your message is about" }),
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(NC-\d{1,8})?$/, "Order numbers look like NC-10482")
    .optional(),
  message: z
    .string()
    .trim()
    .min(1, "Write your message")
    .min(20, "Tell us a little more (at least 20 characters)")
    .max(2000, "Keep your message under 2,000 characters"),
  website: honeypotSchema,
});

export type ContactMessageInput = z.input<typeof contactMessageSchema>;
