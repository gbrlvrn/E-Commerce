/**
 * Variant selection for the product page: which option values exist, which
 * combination is selected, and what to say about its stock. Pure, so it is
 * unit tested and shared by the purchase panel and the sticky mobile bar.
 */
import type { VariantOptions } from "@/db/schema/catalog";

import type { CatalogVariant } from "./types";

export type Selection = Record<string, string>;

export function optionValues(variants: Pick<CatalogVariant, "options">[], name: string): string[] {
  const values: string[] = [];
  for (const variant of variants) {
    const value = variant.options[name];
    if (value && !values.includes(value)) values.push(value);
  }
  return values;
}

function matches(options: VariantOptions, selection: Selection): boolean {
  return Object.entries(selection).every(([name, value]) => options[name] === value);
}

export function findVariant<TVariant extends Pick<CatalogVariant, "options">>(
  variants: TVariant[],
  selection: Selection,
): TVariant | undefined {
  return variants.find(
    (variant) =>
      matches(variant.options, selection) &&
      Object.keys(variant.options).length === Object.keys(selection).length,
  );
}

/** Starts on the first variant that is in stock, so the page opens on something you can buy. */
export function initialSelection(variants: CatalogVariant[]): Selection {
  const variant = variants.find((candidate) => candidate.stock > 0) ?? variants[0];
  return variant ? { ...variant.options } : {};
}

export type ValueState = "available" | "sold-out" | "unavailable";

/** What picking `value` for `name` would give, keeping the other selected options. */
export function valueState(
  variants: CatalogVariant[],
  selection: Selection,
  name: string,
  value: string,
): ValueState {
  const variant = findVariant(variants, { ...selection, [name]: value });
  if (!variant) return "unavailable";
  return variant.stock > 0 ? "available" : "sold-out";
}

/**
 * Picks `value` for `name`. If that combination doesn't exist (say Moss only
 * comes in one size), it moves the other options to the closest variant that
 * does, preferring one in stock.
 */
export function selectValue(
  variants: CatalogVariant[],
  selection: Selection,
  name: string,
  value: string,
): Selection {
  const wanted = { ...selection, [name]: value };
  if (findVariant(variants, wanted)) return wanted;
  const candidates = variants.filter((variant) => variant.options[name] === value);
  const best =
    candidates
      .map((variant) => ({
        variant,
        kept: Object.entries(selection).filter(([key, kept]) => variant.options[key] === kept).length,
      }))
      .sort((a, b) => Number(b.variant.stock > 0) - Number(a.variant.stock > 0) || b.kept - a.kept)[0]
      ?.variant ?? undefined;
  return best ? { ...best.options } : wanted;
}

export type StockLevel = { kind: "in-stock" } | { kind: "low"; remaining: number } | { kind: "sold-out" };

export function stockLevel(variant: Pick<CatalogVariant, "stock" | "lowStockThreshold">): StockLevel {
  if (variant.stock <= 0) return { kind: "sold-out" };
  if (variant.stock <= variant.lowStockThreshold) return { kind: "low", remaining: variant.stock };
  return { kind: "in-stock" };
}

export function stockLabel(level: StockLevel): string {
  switch (level.kind) {
    case "sold-out":
      return "Out of stock";
    case "low":
      return `Only ${level.remaining} left`;
    case "in-stock":
      return "In stock, ships in 1–2 working days";
  }
}
