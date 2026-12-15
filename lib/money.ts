/**
 * Money is always stored and computed as integer minor units (cents/centavos).
 * Formatting is the only place it becomes a decimal.
 */

export const DEFAULT_CURRENCY = "PHP";
export const DEFAULT_LOCALE = "en-PH";

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, locale: string): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    });
    formatters.set(key, cached);
  }
  return cached;
}

export function formatMoney(
  cents: number,
  currency: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
): string {
  if (!Number.isInteger(cents)) {
    throw new TypeError(`formatMoney expects integer cents, received ${cents}`);
  }
  return formatter(currency, locale).format(cents / 100);
}

/** Strips currency symbols and thousands separators. Text with no digits is NaN, not 0. */
function parseAmount(text: string): number {
  const cleaned = text.replace(/[^\d.-]/g, "");
  return /\d/.test(cleaned) ? Number(cleaned) : Number.NaN;
}

/** Converts a decimal amount typed by a person (e.g. "1,250.50") to integer cents. */
export function toCents(amount: string | number): number {
  const numeric = typeof amount === "number" ? amount : parseAmount(amount);
  if (!Number.isFinite(numeric)) {
    throw new TypeError(`Cannot convert "${amount}" to cents`);
  }
  return Math.round(numeric * 100);
}
