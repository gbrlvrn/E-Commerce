import { z } from "zod";

import {
  MAX_OPTION_VALUES,
  MAX_OPTIONS,
  MAX_VARIANTS,
  combinations,
  optionKey,
} from "@/features/admin/products/variant-matrix";
import { toCents } from "@/lib/money";

import { normalizeText } from "./common";

export const PRODUCT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type ProductStatusValue = (typeof PRODUCT_STATUSES)[number];

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX = 80;
export const SEO_TITLE_MAX = 70;
export const SEO_DESCRIPTION_MAX = 160;
export const ALT_MAX = 150;

/** "Linen Napkins (Set of 4)" → "linen-napkins-set-of-4". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Add a URL slug.")
  .max(SLUG_MAX, `Keep the slug under ${SLUG_MAX} characters.`)
  .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single dashes, like stoneware-mug.");

const text = (label: string, max: number) =>
  z
    .string()
    .transform(normalizeText)
    .pipe(z.string().min(1, `Add ${label}.`).max(max, `Keep ${label} under ${max} characters.`));

/** Multi-line copy keeps its line breaks but loses trailing space. */
const longText = (label: string, max: number) =>
  z
    .string()
    .transform((value) => value.trim().replace(/[ \t]+\n/g, "\n"))
    .pipe(
      z
        .string()
        .min(1, `Add ${label}.`)
        .max(max, `Keep ${label} under ${max.toLocaleString("en")} characters.`),
    );

const optionalText = (max: number, message: string) =>
  z
    .string()
    .transform(normalizeText)
    .pipe(z.string().max(max, message))
    .transform((value) => value || null);

const MONEY_PATTERN = /^\d{1,7}(\.\d{1,2})?$/;

/** Pesos typed by a person ("1,250.50") to integer centavos. */
export const moneySchema = z
  .string()
  .transform((value) => value.replace(/[,\s₱]/g, ""))
  .pipe(z.string().regex(MONEY_PATTERN, "Enter an amount like 1250 or 1250.50."))
  .transform((value) => toCents(value));

const priceSchema = moneySchema.pipe(z.number().int().positive("The price must be more than ₱0."));

const compareAtSchema = z.union([
  z.literal("").transform(() => null),
  moneySchema.pipe(z.number().int().positive("The compare-at price must be more than ₱0.")),
]);

const wholeNumber = (label: string, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${label} must be a whole number of 0 or more.`)
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(0)
        .max(max, `${label} can’t be more than ${max.toLocaleString("en")}.`),
    );

export const SKU_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,38}[A-Z0-9]$/;

export const skuSchema = z
  .string()
  .transform((value) => value.trim().toUpperCase())
  .pipe(z.string().regex(SKU_PATTERN, "SKUs are 3 to 40 letters, digits or dashes, like NC-MUG-ASH."));

const optionSchema = z.object({
  name: text("an option name", 30),
  /** Typed as "Ash, Moss, Chalk". */
  values: z
    .string()
    .transform((value) => value.split(",").map(normalizeText).filter(Boolean))
    .pipe(
      z
        .array(z.string().max(30, "Keep each value under 30 characters."))
        .min(1, "Add at least one value, separated by commas.")
        .max(MAX_OPTION_VALUES, `Use at most ${MAX_OPTION_VALUES} values.`)
        .refine((values) => new Set(values.map((v) => v.toLowerCase())).size === values.length, {
          message: "Each value can only appear once.",
        }),
    ),
});

const variantSchema = z.object({
  /** Set for variants that already exist. (Not `id`: useFieldArray reserves that key for its rows.) */
  variantId: z.uuid().optional(),
  options: z.record(z.string(), z.string()),
  sku: skuSchema,
  price: priceSchema,
  compareAt: compareAtSchema,
  /** Only read for new variants: existing stock changes go through the inventory ledger. */
  stock: wholeNumber("Stock", 100_000),
  lowStockThreshold: wholeNumber("The low-stock alert", 10_000),
});

export const MIN_IMAGE_SIZE = 800;

const imageSchema = z.object({
  url: z.string().refine((value) => value.startsWith("https://") || value.startsWith("/uploads/"), {
    message: "Upload the image again.",
  }),
  alt: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(1, "Describe the image for people who can’t see it.")
        .max(ALT_MAX, `Keep alt text under ${ALT_MAX} characters.`),
    ),
  width: z.number().int().min(MIN_IMAGE_SIZE),
  height: z.number().int().min(MIN_IMAGE_SIZE),
  // Seeded placeholders are small JPEGs (up to ~12 KB of base64); uploads make 16px WebPs.
  blurDataUrl: z
    .string()
    .startsWith("data:image/", "Upload the image again.")
    .max(16_000, "Upload the image again.")
    .nullable(),
});

export const productSchema = z
  .object({
    name: text("a name", 120).pipe(z.string().min(2, "Names are at least 2 characters.")),
    slug: slugSchema,
    summary: text("a summary", 160),
    description: longText("a description", 5_000),
    materials: longText("the materials", 1_000),
    care: longText("care instructions", 1_000),
    dimensions: text("the dimensions", 200),
    material: text("a primary material", 40),
    status: z.enum(PRODUCT_STATUSES),
    featured: z.boolean(),
    seoTitle: optionalText(
      SEO_TITLE_MAX,
      `Search engines cut titles after about ${SEO_TITLE_MAX} characters.`,
    ),
    seoDescription: optionalText(
      SEO_DESCRIPTION_MAX,
      `Search engines cut descriptions after about ${SEO_DESCRIPTION_MAX} characters.`,
    ),
    collectionIds: z.array(z.uuid()).max(10),
    options: z.array(optionSchema).max(MAX_OPTIONS, `Use at most ${MAX_OPTIONS} options.`),
    variants: z
      .array(variantSchema)
      .min(1, "Add at least one variant.")
      .max(MAX_VARIANTS, `A product can have at most ${MAX_VARIANTS} variants.`),
    images: z.array(imageSchema).min(1, "Add at least one image.").max(12, "Use at most 12 images."),
  })
  .superRefine((product, ctx) => {
    const names = product.options.map((option) => option.name);
    if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "Each option needs a different name." });
      return;
    }

    // The variants must be exactly the option matrix: one row per combination.
    const expected = new Set(combinations(product.options).map((values) => optionKey(values, names)));
    const seen = new Set<string>();
    const skus = new Map<string, number>();
    product.variants.forEach((variant, index) => {
      const keys = Object.keys(variant.options);
      const key = optionKey(variant.options, names);
      if (keys.length !== names.length || !expected.has(key) || seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["variants"],
          message: "The variants no longer match the options. Rebuild them from the options.",
        });
      }
      seen.add(key);

      const first = skus.get(variant.sku);
      if (first !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["variants", index, "sku"],
          message: `Variant ${first + 1} already uses this SKU.`,
        });
      } else {
        skus.set(variant.sku, index);
      }

      if (variant.compareAt !== null && variant.compareAt <= variant.price) {
        ctx.addIssue({
          code: "custom",
          path: ["variants", index, "compareAt"],
          message: "The compare-at price must be higher than the price.",
        });
      }
    });
    if (seen.size !== expected.size) {
      ctx.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Every option combination needs a variant. Rebuild them from the options.",
      });
    }
  });

/** What the form holds: strings for every typed number. */
export type ProductFormValues = z.input<typeof productSchema>;
export type ProductInput = z.output<typeof productSchema>;

export const productStatusChangeSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(100),
  status: z.enum(PRODUCT_STATUSES),
});
