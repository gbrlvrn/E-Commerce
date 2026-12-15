import { io } from "next/cache";

import { exportCustomers, parseCustomerQuery } from "@/features/admin/customers/queries";
import { SEGMENT_LABELS } from "@/features/admin/customers/segments";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

/** The customers table as CSV, with the same filters, search and sort as on screen. Money in pesos. */
export async function GET(request: Request): Promise<Response> {
  await io();
  const rows = await exportCustomers(parseCustomerQuery(requestParams(request)), new Date());
  const pesos = (cents: number) => (cents / 100).toFixed(2);
  return csvResponse(
    "customers",
    [
      "Name",
      "Email",
      "Segments",
      "Tags",
      "Orders",
      "Lifetime value (PHP)",
      "Average order (PHP)",
      "First order",
      "Last order",
      "Last seen",
      "Joined",
    ],
    rows.map((row) => [
      row.name,
      row.email,
      row.segments.map((segment) => SEGMENT_LABELS[segment]).join("; "),
      row.tags.join("; "),
      row.orderCount,
      pesos(row.lifetimeValueCents),
      pesos(row.averageOrderCents),
      row.firstOrderAt?.toISOString() ?? "",
      row.lastOrderAt?.toISOString() ?? "",
      row.lastSeenAt?.toISOString() ?? "",
      row.createdAt.toISOString(),
    ]),
  );
}
