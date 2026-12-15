import "server-only";

import { type CsvCell, toCsv } from "@/lib/csv";

/** A CSV download named after the table and the Manila date, never cached. */
export function csvResponse(
  name: string,
  header: readonly string[],
  rows: readonly (readonly CsvCell[])[],
): Response {
  const day = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return new Response(toCsv(header, rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="nord-and-clay-${name}-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}

/** Search params of a request, in the shape the table parsers take. */
export function requestParams(request: Request): Record<string, string> {
  return Object.fromEntries(new URL(request.url).searchParams);
}
