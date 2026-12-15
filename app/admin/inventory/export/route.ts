import { exportInventory, parseInventoryQuery } from "@/features/admin/inventory/queries";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

/** The inventory table as CSV, with the same filters, search and sort as on screen. */
export async function GET(request: Request): Promise<Response> {
  const rows = await exportInventory(parseInventoryQuery(requestParams(request)));
  return csvResponse(
    "inventory",
    ["Product", "Variant", "SKU", "Product status", "Stock", "Low-stock alert"],
    rows.map((row) => [
      row.productName,
      row.title,
      row.sku,
      row.productStatus,
      row.stock,
      row.lowStockThreshold,
    ]),
  );
}
