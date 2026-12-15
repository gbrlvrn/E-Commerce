import { exportReviews, parseReviewQuery } from "@/features/admin/reviews/queries";
import { csvResponse, requestParams } from "@/features/admin/table/csv-response";

/** The reviews list as CSV, with the same filters, search and sort as on screen. */
export async function GET(request: Request): Promise<Response> {
  const rows = await exportReviews(parseReviewQuery(requestParams(request)));
  return csvResponse(
    "reviews",
    [
      "Submitted",
      "Status",
      "Rating",
      "Title",
      "Review",
      "Product",
      "Customer",
      "Email",
      "Verified buyer",
      "Moderated",
    ],
    rows.map((row) => [
      row.createdAt.toISOString(),
      row.status,
      row.rating,
      row.title,
      row.body,
      row.productName,
      row.customerName,
      row.customerEmail,
      row.verifiedPurchase ? "Yes" : "No",
      row.moderatedAt?.toISOString() ?? "",
    ]),
  );
}
