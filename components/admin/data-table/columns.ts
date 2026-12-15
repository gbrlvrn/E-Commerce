import {
  type ColumnHelper,
  columnVisibilityFeature,
  createColumnHelper,
  type RowData,
  tableFeatures,
} from "@tanstack/react-table";

/** The one feature set every admin table uses: TanStack owns column definitions and visibility. */
export const adminTableFeatures = tableFeatures({ columnVisibilityFeature });
export type AdminTableFeatures = typeof adminTableFeatures;

export function adminColumnHelper<TData extends RowData>() {
  return createColumnHelper<AdminTableFeatures, TData>();
}

/** The column list a table passes in: whatever `adminColumnHelper<T>().columns([...])` returns. */
export type AdminColumns<TData extends RowData> = ReturnType<
  ColumnHelper<AdminTableFeatures, TData>["columns"]
>;
