import { exportLedger, parseLedgerQuery } from "@/features/admin/inventory/queries";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";
import { REASON_LABELS } from "@/lib/validations/inventory";

/** The stock ledger as CSV, with the same filters, search and sort as on screen. */
export async function GET(request: Request): Promise<Response> {
  const rows = await exportLedger(parseLedgerQuery(requestParams(request)));
  return csvResponse(
    "stock-history",
    ["When (UTC)", "Product", "Variant", "SKU", "Change", "Stock after", "Reason", "By", "Order", "Note"],
    rows.map((row) => [
      row.createdAt.toISOString(),
      row.productName,
      row.title,
      row.sku,
      row.delta,
      row.stockAfter,
      REASON_LABELS[row.reason],
      row.actorName ?? "System",
      row.orderNumber ?? "",
      row.note ?? "",
    ]),
  );
}
