import { z } from "zod";

import { emailSchema, honeypotSchema, nameSchema } from "./common";

export const contactTopics = [
  { value: "order", label: "An existing order" },
  { value: "product", label: "A product question" },
  { value: "wholesale", label: "Wholesale or custom work" },
  { value: "other", label: "Something else" },
] as const;

export const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  topic: z.enum(["order", "product", "wholesale", "other"], { error: "Choose what your message is about" }),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little more (at least 20 characters)")
    .max(2000, "Keep your message under 2,000 characters"),
  subscribe: z.boolean(),
  company: honeypotSchema,
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactValues = z.output<typeof contactSchema>;
