import { z } from "zod";

import { discountCodeSchema } from "@/features/cart/discounts";

import { toCents } from "@/lib/money";

import { moneySchema } from "./product";

export const DISCOUNT_TYPES = ["PERCENTAGE", "FIXED"] as const;
export const DISCOUNT_SCOPES = ["ALL", "COLLECTION", "PRODUCT"] as const;

const DATETIME_LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** A datetime-local value ("2026-12-01T09:00"), read as Manila time. Empty means no limit. */
const manilaDateTime = z.union([
  z.literal("").transform(() => null),
  z
    .string()
    .regex(DATETIME_LOCAL, "Enter a date and time.")
    .transform((value) => new Date(`${value}:00+08:00`))
    .refine((date) => !Number.isNaN(date.getTime()), "Enter a real date."),
]);

/** The reverse, for filling the form: a Manila datetime-local string. */
export function toManilaInput(date: Date | null): string {
  if (!date) return "";
  return new Date(date.getTime() + 8 * 3_600_000).toISOString().slice(0, 16);
}

const optionalLimit = (label: string) =>
  z.union([
    z.literal("").transform(() => null),
    z
      .string()
      .trim()
      .regex(/^\d+$/, `${label} must be a whole number.`)
      .transform(Number)
      .pipe(z.number().int().min(1, `${label} must be at least 1.`).max(1_000_000, `${label} is too large.`)),
  ]);

export const discountFormSchema = z
  .object({
    code: discountCodeSchema,
    description: z
      .string()
      .trim()
      .min(3, "Describe the discount in at least 3 characters.")
      .max(120, "Keep the description under 120 characters."),
    type: z.enum(DISCOUNT_TYPES),
    /** Whole percent for PERCENTAGE, pesos for FIXED; checked per type below. */
    value: z.string().trim(),
    scope: z.enum(DISCOUNT_SCOPES),
    collectionId: z.string(),
    productId: z.string(),
    minSubtotal: z.union([z.literal("").transform(() => 0), moneySchema]),
    startsAt: manilaDateTime,
    endsAt: manilaDateTime,
    usageLimit: optionalLimit("The total limit"),
    perCustomerLimit: optionalLimit("The per-customer limit"),
    active: z.boolean(),
  })
  // Cross-field checks run even when other fields fail (`when`), so every
  // error shows on the first submit. They only read fields that are already
  // valid strings, numbers or dates at that point.
  .superRefine(
    (input, context) => {
      if (input.type === "PERCENTAGE") {
        if (!/^\d{1,3}$/.test(input.value) || Number(input.value) < 1 || Number(input.value) > 100) {
          context.addIssue({
            code: "custom",
            path: ["value"],
            message: "Enter a whole percent from 1 to 100.",
          });
        }
      } else if (!moneySchema.pipe(z.number().int().positive()).safeParse(input.value).success) {
        context.addIssue({ code: "custom", path: ["value"], message: "Enter an amount over ₱0, like 500." });
      }
      const uuid = z.uuid();
      if (input.scope === "COLLECTION" && !uuid.safeParse(input.collectionId).success) {
        context.addIssue({ code: "custom", path: ["collectionId"], message: "Choose a collection." });
      }
      if (input.scope === "PRODUCT" && !uuid.safeParse(input.productId).success) {
        context.addIssue({ code: "custom", path: ["productId"], message: "Choose a product." });
      }
      const { startsAt, endsAt, usageLimit, perCustomerLimit } = input;
      if (startsAt instanceof Date && endsAt instanceof Date && endsAt <= startsAt) {
        context.addIssue({ code: "custom", path: ["endsAt"], message: "The end must be after the start." });
      }
      if (
        typeof usageLimit === "number" &&
        typeof perCustomerLimit === "number" &&
        perCustomerLimit > usageLimit
      ) {
        context.addIssue({
          code: "custom",
          path: ["perCustomerLimit"],
          message: "The per-customer limit can’t be more than the total limit.",
        });
      }
    },
    { when: () => true },
  )
  .transform((input) => ({
    code: input.code,
    description: input.description,
    type: input.type,
    value: input.type === "PERCENTAGE" ? Number(input.value) : toCents(input.value.replace(/[,\s₱]/g, "")),
    scope: input.scope,
    collectionId: input.scope === "COLLECTION" ? input.collectionId : null,
    productId: input.scope === "PRODUCT" ? input.productId : null,
    minSubtotalCents: input.minSubtotal,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    usageLimit: input.usageLimit,
    perCustomerLimit: input.perCustomerLimit,
    active: input.active,
  }));

export type DiscountFormValues = z.input<typeof discountFormSchema>;
export type DiscountInput = z.output<typeof discountFormSchema>;

export const discountStatusChangeSchema = z.object({
  ids: z.array(z.uuid()).min(1, "Select at least one discount.").max(100),
  active: z.boolean(),
});
