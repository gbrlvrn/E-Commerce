"use client";

import { type ColumnVisibilityState, type RowData, useTable } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PAGE_SIZES, pageCount } from "@/features/admin/table/params";
import type { SavedView, TableKey } from "@/features/admin/table/views";
import { cn } from "@/lib/utils";

import { type AdminColumns, adminTableFeatures } from "./columns";
import { ColumnsMenu } from "./columns-menu";
import { SavedViewsMenu } from "./saved-views-menu";
import { useTableUrl } from "./use-table-url";

export interface TableState {
  page: number;
  size: number;
  sort: string;
  dir: "asc" | "desc";
  q: string;
  total: number;
}

interface DataTableProps<TData extends RowData> {
  tableKey: TableKey;
  /** Accessible name for the table, e.g. "Orders". */
  label: string;
  columns: AdminColumns<TData>;
  data: TData[];
  state: TableState;
  getRowId: (row: TData) => string;
  /** Names a row for its selection checkbox, e.g. the order number or product name. */
  rowLabel: (row: TData) => string;
  /** Columns the server can sort by; their ids must match the sort keys. */
  sortable: readonly string[];
  /** Columns whose header and cells align right (money, counts). */
  numeric?: readonly string[];
  searchLabel: string;
  /** Table-specific filter controls, rendered in the toolbar. */
  filters?: ReactNode;
  /** True when any filter is applied, so an empty result says "no matches" rather than "nothing yet". */
  filtered: boolean;
  savedViews: SavedView[];
  /** CSV route; the current filters and sort are appended. */
  exportHref?: string;
  bulkActions?: (selected: string[], clear: () => void) => ReactNode;
  empty: { title: string; description: string; action?: ReactNode };
}

/**
 * The admin data table. The server fetches one page for the filters, sort and
 * search in the URL; this renders it with column visibility, row selection
 * and bulk actions, saved views and CSV export.
 */
export function DataTable<TData extends RowData>({
  tableKey,
  label,
  columns,
  data,
  state,
  getRowId,
  rowLabel,
  sortable,
  numeric = [],
  searchLabel,
  filters,
  filtered,
  savedViews,
  exportHref,
  bulkActions,
  empty,
}: DataTableProps<TData>) {
  const { params, pending, update } = useTableUrl();
  const query = params.toString();

  // Hidden columns live in the URL (so saved views and shared links keep them)
  // but toggling one only rewrites the address: no new rows are needed.
  const hidden = (params.get("hide") ?? "").split(",").filter(Boolean);
  const columnVisibility: ColumnVisibilityState = Object.fromEntries(hidden.map((id) => [id, false]));
  const setHidden = (next: string[]) => {
    const url = new URL(window.location.href);
    if (next.length > 0) url.searchParams.set("hide", next.join(","));
    else url.searchParams.delete("hide");
    window.history.replaceState(null, "", url);
  };

  const table = useTable({
    features: adminTableFeatures,
    columns,
    data,
    getRowId: (row) => getRowId(row),
    state: { columnVisibility },
    onColumnVisibilityChange: (updater) => {
      const next = typeof updater === "function" ? updater(columnVisibility) : updater;
      setHidden(Object.keys(next).filter((id) => next[id] === false));
    },
  });

  // Selection is per page of results: a new query starts with nothing selected.
  const [selection, setSelection] = useState<{ query: string; ids: Set<string> }>({ query, ids: new Set() });
  const selected = selection.query === query ? selection.ids : new Set<string>();
  const pageIds = data.map((row) => getRowId(row));
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const someSelected = !allSelected && pageIds.some((id) => selected.has(id));
  const setSelected = (ids: Set<string>) => setSelection({ query, ids });
  const clearSelection = () => setSelected(new Set());

  const pages = pageCount(state.total, state.size);
  const from = state.total === 0 ? 0 : (state.page - 1) * state.size + 1;
  const to = Math.min(state.page * state.size, state.total);
  const visibleColumns = table.getVisibleLeafColumns();
  const selectable = bulkActions !== undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <SearchBox key={state.q} label={searchLabel} initial={state.q} onSearch={(q) => update({ q })} />
          {filters}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SavedViewsMenu tableKey={tableKey} views={savedViews} />
          <ColumnsMenu
            columns={table.getAllLeafColumns().map((column) => ({
              id: column.id,
              label: typeof column.columnDef.header === "string" ? column.columnDef.header : column.id,
              visible: column.getIsVisible(),
              canHide: column.getCanHide(),
            }))}
            onToggle={(id, visible) => table.getColumn(id)?.toggleVisibility(visible)}
          />
          {exportHref ? (
            <Button asChild variant="secondary" size="sm">
              <a href={`${exportHref}${query ? `?${query}` : ""}`} download>
                <Download aria-hidden="true" size={16} strokeWidth={1.5} />
                Export CSV
              </a>
            </Button>
          ) : null}
        </div>
      </div>

      {selectable && selected.size > 0 ? (
        <div
          role="region"
          aria-label="Bulk actions"
          className="flex flex-wrap items-center gap-3 rounded-md border border-border-strong bg-surface-muted px-4 py-2"
        >
          <p className="text-sm font-medium tabular">{selected.size} selected</p>
          {bulkActions([...selected], clearSelection)}
          <Button variant="ghost" size="sm" onClick={clearSelection} className="ml-auto">
            Clear selection
          </Button>
        </div>
      ) : null}

      <div
        className={cn(
          "overflow-x-auto rounded-md border border-border bg-surface transition-opacity duration-150",
          pending && "opacity-60",
        )}
        aria-busy={pending || undefined}
      >
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">
            {label}, {state.total === 0 ? "no results" : `rows ${from} to ${to} of ${state.total}`}
          </caption>
          <thead className="border-b border-border bg-surface-muted/60 text-xs text-ink-muted">
            <tr>
              {selectable ? (
                <th scope="col" className="w-12 px-4 py-3">
                  <Checkbox
                    aria-label="Select all rows on this page"
                    checked={allSelected ? true : someSelected ? "indeterminate" : false}
                    onCheckedChange={(checked) => setSelected(new Set(checked === true ? pageIds : []))}
                    disabled={pageIds.length === 0}
                  />
                </th>
              ) : null}
              {visibleColumns.map((column) => {
                const isSorted = state.sort === column.id;
                const canSort = sortable.includes(column.id);
                const end = numeric.includes(column.id);
                const header = typeof column.columnDef.header === "string" ? column.columnDef.header : "";
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={isSorted ? (state.dir === "asc" ? "ascending" : "descending") : undefined}
                    className={cn("px-4 py-3 font-medium whitespace-nowrap", end && "text-right")}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() =>
                          update({ sort: column.id, dir: isSorted && state.dir === "desc" ? "asc" : "desc" })
                        }
                        className={cn(
                          "-mx-1 inline-flex items-center gap-1 rounded-xs px-1 hover:text-ink focus-visible:focus-ring",
                          isSorted && "text-ink",
                        )}
                      >
                        {header}
                        {isSorted ? (
                          state.dir === "asc" ? (
                            <ArrowUp aria-hidden="true" size={12} strokeWidth={2} />
                          ) : (
                            <ArrowDown aria-hidden="true" size={12} strokeWidth={2} />
                          )
                        ) : (
                          <ArrowUpDown aria-hidden="true" size={12} strokeWidth={2} className="opacity-40" />
                        )}
                      </button>
                    ) : (
                      header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={cn(
                  "border-b border-border last:border-b-0 hover:bg-surface-muted/50",
                  selected.has(row.id) && "bg-surface-muted",
                )}
              >
                {selectable ? (
                  <td className="w-12 px-4 py-3">
                    <Checkbox
                      aria-label={`Select ${rowLabel(row.original)}`}
                      checked={selected.has(row.id)}
                      onCheckedChange={(checked) => {
                        const next = new Set(selected);
                        if (checked === true) next.add(row.id);
                        else next.delete(row.id);
                        setSelected(next);
                      }}
                    />
                  </td>
                ) : null}
                {row.getVisibleCells().map((cell, index) => (
                  <td
                    key={cell.id}
                    id={index === 0 ? `${tableKey}-${row.id}-name` : undefined}
                    className={cn(
                      "px-4 py-3 align-middle whitespace-nowrap",
                      numeric.includes(cell.column.id) && "text-right font-mono tabular",
                    )}
                  >
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {state.total === 0 ? (
          filtered ? (
            <EmptyState
              icon={Search}
              title="No matches"
              description="Nothing fits these filters. Try a broader search or clear them."
            >
              <Button variant="secondary" size="sm" onClick={() => update(clearedFilters(params))}>
                Clear filters
              </Button>
            </EmptyState>
          ) : (
            <EmptyState title={empty.title} description={empty.description}>
              {empty.action}
            </EmptyState>
          )
        ) : null}
      </div>

      <nav
        aria-label={`${label} pages`}
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-sm text-ink-muted tabular" aria-live="polite">
          {state.total === 0 ? "No results" : `Showing ${from}–${to} of ${state.total}`}
        </p>
        <div className="flex items-center gap-2">
          <PageSizeSelect value={state.size} onChange={(size) => update({ size: String(size) })} />
          <Button
            variant="secondary"
            size="sm"
            disabled={state.page <= 1}
            onClick={() => update({ page: String(state.page - 1) }, false)}
          >
            <ChevronLeft aria-hidden="true" size={16} strokeWidth={1.5} />
            <span className="sr-only">Previous page</span>
          </Button>
          <span className="text-sm text-ink-muted tabular">
            Page {state.page} of {pages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={state.page >= pages}
            onClick={() => update({ page: String(state.page + 1) }, false)}
          >
            <ChevronRight aria-hidden="true" size={16} strokeWidth={1.5} />
            <span className="sr-only">Next page</span>
          </Button>
        </div>
      </nav>
    </div>
  );
}

/** Keeps sort, size and hidden columns; drops search and every filter. */
function clearedFilters(params: URLSearchParams): Record<string, null> {
  const keep = new Set(["sort", "dir", "size", "hide"]);
  return Object.fromEntries([...params.keys()].filter((key) => !keep.has(key)).map((key) => [key, null]));
}

/** Searches on submit and after a short pause in typing. */
function SearchBox({
  label,
  initial,
  onSearch,
}: {
  label: string;
  initial: string;
  onSearch: (q: string) => void;
}) {
  const id = useId();
  const [value, setValue] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <form
      role="search"
      className="relative w-full sm:w-2xs"
      onSubmit={(event) => {
        event.preventDefault();
        clearTimeout(timer.current);
        onSearch(value.trim());
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        size={16}
        strokeWidth={1.5}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
      />
      <Input
        id={id}
        type="search"
        value={value}
        placeholder={label}
        className="pr-8 pl-8"
        onChange={(event) => {
          const next = event.target.value;
          setValue(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onSearch(next.trim()), 350);
        }}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue("");
            clearTimeout(timer.current);
            onSearch("");
          }}
          className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-xs text-ink-muted hover:text-ink focus-visible:focus-ring"
        >
          <X aria-hidden="true" size={16} strokeWidth={1.5} />
          <span className="sr-only">Clear search</span>
        </button>
      ) : null}
    </form>
  );
}

function PageSizeSelect({ value, onChange }: { value: number; onChange: (size: number) => void }) {
  return (
    <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
      <SelectTrigger aria-label="Rows per page" className="h-[36px] w-[88px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PAGE_SIZES.map((size) => (
          <SelectItem key={size} value={String(size)}>
            {size} rows
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
