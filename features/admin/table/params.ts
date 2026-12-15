/**
 * Admin tables keep their state in the URL (page, size, sort, search and
 * filters), so the server can query exactly one page, views can be saved and
 * shared as links, and the back button works.
 */

export const PAGE_SIZES = [20, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

export type SearchParams = Record<string, string | string[] | undefined>;

export interface TableQuery<TSort extends string> {
  page: number;
  size: PageSize;
  sort: TSort;
  dir: "asc" | "desc";
  /** Free-text search, trimmed and capped. */
  q: string;
}

export interface TableConfig<TSort extends string> {
  sorts: readonly TSort[];
  defaultSort: TSort;
  defaultDir: "asc" | "desc";
}

/** The first value of a query parameter. */
export function param(params: SearchParams, key: string): string | undefined {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

/** A parameter restricted to known values: anything else is ignored. */
export function oneOf<T extends string>(
  params: SearchParams,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const value = param(params, key);
  return allowed.find((candidate) => candidate === value);
}

export function parseTableQuery<TSort extends string>(
  params: SearchParams,
  config: TableConfig<TSort>,
): TableQuery<TSort> {
  const pageNumber = Number.parseInt(param(params, "page") ?? "", 10);
  const sizeNumber = Number(param(params, "size"));
  const dir = param(params, "dir");
  return {
    page: Number.isSafeInteger(pageNumber) && pageNumber > 0 ? Math.min(pageNumber, 10_000) : 1,
    size: PAGE_SIZES.find((size) => size === sizeNumber) ?? PAGE_SIZES[0],
    sort: oneOf(params, "sort", config.sorts) ?? config.defaultSort,
    dir: dir === "asc" || dir === "desc" ? dir : config.defaultDir,
    q: (param(params, "q") ?? "").trim().replace(/\s+/g, " ").slice(0, 100),
  };
}

/** Escapes LIKE wildcards so a search for "50%" matches the text, not everything. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}
