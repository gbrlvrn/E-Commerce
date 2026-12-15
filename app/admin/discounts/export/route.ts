import { io } from "next/cache";

import { exportDiscounts, parseDiscountQuery } from "@/features/admin/discounts/queries";
import { DISCOUNT_STATUS_LABELS } from "@/features/admin/discounts/status";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

/** The discounts table as CSV, with the same filters, search and sort as on screen. Money in pesos. */
export async function GET(request: Request): Promise<Response> {
  const params = requestParams(request);
  await io();
  const rows = await exportDiscounts(parseDiscountQuery(params), new Date());
  const pesos = (cents: number) => (cents / 100).toFixed(2);
  return csvResponse(
    "discounts",
    [
      "Code",
      "Description",
      "Status",
      "Type",
      "Value",
      "Applies to",
      "Minimum spend (PHP)",
      "Starts",
      "Ends",
      "Uses",
      "Total limit",
      "Per-customer limit",
      "Given away (PHP)",
    ],
    rows.map((row) => [
      row.code,
      row.description,
      DISCOUNT_STATUS_LABELS[row.status],
      row.type === "PERCENTAGE" ? "Percentage" : "Fixed",
      row.type === "PERCENTAGE" ? row.value : pesos(row.value),
      row.scope === "ALL" ? "Whole store" : (row.scopeName ?? ""),
      pesos(row.minSubtotalCents),
      row.startsAt?.toISOString() ?? "",
      row.endsAt?.toISOString() ?? "",
      row.usageCount,
      row.usageLimit ?? "",
      row.perCustomerLimit ?? "",
      pesos(row.discountedCents),
    ]),
  );
}
