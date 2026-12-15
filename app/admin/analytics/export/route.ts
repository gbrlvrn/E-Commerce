import { io } from "next/cache";

import { getAnalytics } from "@/features/admin/analytics/queries";
import { parseAnalyticsRange } from "@/features/admin/analytics/range";
import { param } from "@/features/admin/table/params";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

/** Every figure on the analytics page for the requested range, one section per block. Money in pesos. */
export async function GET(request: Request): Promise<Response> {
  const params = requestParams(request);
  await io();
  const range = parseAnalyticsRange(
    { range: param(params, "range"), from: param(params, "from"), to: param(params, "to") },
    new Date(),
  );
  const data = await getAnalytics(range);
  const pesos = (cents: number) => (cents / 100).toFixed(2);
  const rows: (string | number)[][] = [
    ...data.series.map((point) => ["Revenue", point.bucket, "Revenue (PHP)", pesos(point.revenue)]),
    ...data.series.map((point) => [
      "Revenue",
      point.bucket,
      "Previous period revenue (PHP)",
      pesos(point.previous),
    ]),
    ...data.series.map((point) => ["Revenue", point.bucket, "Orders", point.orders]),
    ...data.funnel.map((step) => ["Funnel", `${range.from} to ${range.to}`, step.label, step.visitors]),
    ...data.collections.flatMap((row) => [
      ["Sales by collection", row.name, "Sales (PHP)", pesos(row.revenue)],
      ["Sales by collection", row.name, "Units", row.units],
    ]),
    ...data.customers.series.flatMap((point) => [
      ["Customers", point.bucket, "First orders", point.newOrders],
      ["Customers", point.bucket, "Repeat orders", point.returningOrders],
    ]),
  ];
  return csvResponse(
    `analytics-${range.from}-to-${range.to}`,
    ["Section", "Period or name", "Measure", "Value"],
    rows,
  );
}
