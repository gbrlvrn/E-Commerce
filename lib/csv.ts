/**
 * CSV for spreadsheet exports (RFC 4180, CRLF line endings, a BOM so Excel
 * reads UTF-8 names correctly).
 */

export type CsvCell = string | number | boolean | null | undefined;

/**
 * Spreadsheet apps run cells starting with = + - @ (or a tab/CR) as formulas,
 * so a customer named "=HYPERLINK(...)" could attack whoever opens the export.
 * Such text cells get a leading apostrophe; real numbers are left alone.
 */
function neutralize(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  const text = typeof value === "string" ? neutralize(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: readonly string[], rows: readonly (readonly CsvCell[])[]): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(","));
  return `﻿${lines.join("\r\n")}\r\n`;
}
