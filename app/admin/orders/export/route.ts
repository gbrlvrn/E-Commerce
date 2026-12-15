import { exportOrders, parseOrderQuery } from "@/features/admin/orders/queries";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

const isoDateTime = (date: Date) => date.toISOString();

/** The orders table as CSV, with the same filters, search and sort as on screen. */
export async function GET(request: Request): Promise<Response> {
  const rows = await exportOrders(parseOrderQuery(requestParams(request)));
  return csvResponse(
    "orders",
    ["Order", "Placed (UTC)", "Customer", "Email", "Status", "Items", "Total (PHP)"],
    rows.map((row) => [
      row.number,
      isoDateTime(row.placedAt),
      row.customerName,
      row.email,
      row.status,
      row.items,
      (row.totalCents / 100).toFixed(2),
    ]),
  );
}
