/**
 * The variant matrix: every combination of option values is one variant.
 * Pure functions shared by the product form (to build rows as options change)
 * and the server (to check what the form sent).
 */

export interface OptionDef {
  name: string;
  values: string[];
}

export type OptionValues = Record<string, string>;

export const MAX_OPTIONS = 3;
export const MAX_OPTION_VALUES = 20;
export const MAX_VARIANTS = 100;

/** Every combination, in option order: Glaze × Size gives Ash/S, Ash/M, Moss/S, ... */
export function combinations(options: readonly OptionDef[]): OptionValues[] {
  return options.reduce<OptionValues[]>(
    (rows, option) => rows.flatMap((row) => option.values.map((value) => ({ ...row, [option.name]: value }))),
    [{}],
  );
}

/** A stable key for one combination, independent of object key order. */
export function optionKey(values: OptionValues, names: readonly string[]): string {
  return names.map((name) => values[name] ?? "").join("\u0000");
}

/** "Ash / 350ml"; a product without options has one variant called "Default". */
export function variantTitle(values: OptionValues, names: readonly string[]): string {
  return names.length === 0 ? "Default" : names.map((name) => values[name]).join(" / ");
}

const skuPart = (text: string): string =>
  text
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase();

/** House SKU format: NC-PLA-CHA-MED (last word of the product name, then each option value). */
export function skuFor(productName: string, values: readonly string[]): string {
  const words = productName.trim().split(/\s+/).filter(Boolean);
  const base = skuPart(words.at(-1) ?? "") || "ITEM";
  return ["NC", base, ...values.map(skuPart).filter(Boolean)].join("-");
}

/**
 * Rebuilds the variant rows after the options change. Rows whose combination
 * still exists keep everything (id, price, SKU, stock); new combinations are
 * made by `make`, usually copying the first row's price.
 */
export function syncVariants<TVariant extends { options: OptionValues }>(
  options: readonly OptionDef[],
  current: readonly TVariant[],
  make: (values: OptionValues) => TVariant,
): TVariant[] {
  const names = options.map((option) => option.name);
  const existing = new Map(current.map((variant) => [optionKey(variant.options, names), variant]));
  return combinations(options).map((values) => existing.get(optionKey(values, names)) ?? make(values));
}
