import { z } from "zod";

import { normalizeText } from "./common";

export const reviewSchema = z.object({
  productId: z.uuid(),
  rating: z
    .number({ error: "Choose a rating from 1 to 5 stars" })
    .int()
    .min(1, "Choose a rating from 1 to 5 stars")
    .max(5, "Choose a rating from 1 to 5 stars"),
  title: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(3, "Give your review a title of at least 3 characters")
        .max(80, "Keep the title to 80 characters or fewer"),
    ),
  body: z
    .string()
    .trim()
    .min(20, "Tell us a little more: at least 20 characters")
    .max(2000, "Keep your review to 2000 characters or fewer"),
});

export type ReviewInput = z.input<typeof reviewSchema>;
