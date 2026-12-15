import { cn } from "@/lib/utils";

export interface BarListRow {
  label: string;
  /** Sets the bar length, relative to the largest value. */
  value: number;
  /** Cells after the label, already formatted; the first is the one the bar measures. */
  cells: string[];
}

/**
 * A table whose first column carries a horizontal bar: readable as a plain
 * table by screen readers and in print, with exact figures always visible.
 */
export function BarList({
  caption,
  headers,
  rows,
  emptyText,
}: {
  caption: string;
  headers: [string, ...string[]];
  rows: BarListRow[];
  emptyText: string;
}) {
  if (rows.length === 0) return <p className="text-sm text-ink-muted">{emptyText}</p>;
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[20rem] text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-xs text-ink-muted">
          <tr>
            {headers.map((header, index) => (
              <th
                key={header}
                scope="col"
                className={cn("pb-2 font-medium", index === 0 ? "text-left" : "pl-3 text-right")}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-border">
              <th scope="row" className="w-2/5 py-3 pr-4 text-left font-normal">
                <span className="block">{row.label}</span>
                <span aria-hidden="true" className="mt-2 block h-2 rounded-xs bg-surface-muted">
                  <span
                    className="block h-full rounded-xs bg-ink"
                    style={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 1 : 0)}%` }}
                  />
                </span>
              </th>
              {row.cells.map((cell, index) => (
                <td key={index} className="py-3 pl-3 text-right font-mono whitespace-nowrap tabular">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
