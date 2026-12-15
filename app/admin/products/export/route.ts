import { exportProducts, parseProductQuery } from "@/features/admin/products/queries";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

/** The products table as CSV, with the same filters, search and sort as on screen. */
export async function GET(request: Request): Promise<Response> {
  const rows = await exportProducts(parseProductQuery(requestParams(request)));
  return csvResponse(
    "products",
    [
      "Product",
      "Slug",
      "Status",
      "Variants",
      "Min price (PHP)",
      "Max price (PHP)",
      "Stock",
      "Low-stock variants",
      "Updated (UTC)",
    ],
    rows.map((row) => [
      row.name,
      row.slug,
      row.status,
      row.variants,
      (row.minPriceCents / 100).toFixed(2),
      (row.maxPriceCents / 100).toFixed(2),
      row.stock,
      row.lowStock,
      row.updatedAt.toISOString(),
    ]),
  );
}
