import "server-only";

import { and, asc, count, desc, eq, ilike, or, type SQL, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { products, reviews, users } from "@/db/schema";
import type { ReviewStatus } from "@/db/schema/enums";

import { requirePermission } from "../guard";
import { likePattern, oneOf, parseTableQuery, type SearchParams, type TableQuery } from "../table/params";

export const REVIEW_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const satisfies readonly ReviewStatus[];
export const REVIEW_SORTS = ["created", "rating"] as const;
export const RATING_FILTERS = ["1", "2", "3", "4", "5"] as const;

export interface ReviewQuery extends TableQuery<(typeof REVIEW_SORTS)[number]> {
  status: ReviewStatus | undefined;
  rating: number | undefined;
}

export function parseReviewQuery(params: SearchParams): ReviewQuery {
  const rating = oneOf(params, "rating", RATING_FILTERS);
  return {
    ...parseTableQuery(params, { sorts: REVIEW_SORTS, defaultSort: "created", defaultDir: "desc" }),
    status: oneOf(params, "status", REVIEW_STATUSES),
    rating: rating ? Number(rating) : undefined,
  };
}

export interface ReviewRow {
  id: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
  verifiedPurchase: boolean;
  createdAt: Date;
  moderatedAt: Date | null;
  productName: string;
  productSlug: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
}

function reviewWhere(query: ReviewQuery): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.status) conditions.push(eq(reviews.status, query.status));
  if (query.rating) conditions.push(eq(reviews.rating, query.rating));
  if (query.q) {
    const pattern = likePattern(query.q);
    const match = or(
      ilike(reviews.title, pattern),
      ilike(reviews.body, pattern),
      ilike(products.name, pattern),
      ilike(users.name, pattern),
      ilike(users.email, pattern),
    );
    if (match) conditions.push(match);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

const reviewSelect = () =>
  db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      status: reviews.status,
      verifiedPurchase: reviews.verifiedPurchase,
      createdAt: reviews.createdAt,
      moderatedAt: reviews.moderatedAt,
      productName: products.name,
      productSlug: products.slug,
      customerId: users.id,
      customerName: users.name,
      customerEmail: users.email,
    })
    .from(reviews)
    .innerJoin(products, eq(products.id, reviews.productId))
    .innerJoin(users, eq(users.id, reviews.userId));

/** Waiting reviews always come first, so the list works as a queue; then the chosen sort. */
function reviewOrder(query: ReviewQuery) {
  const column = query.sort === "rating" ? reviews.rating : reviews.createdAt;
  return [
    sql`(${reviews.status} = 'PENDING') desc`,
    query.dir === "asc" ? asc(column) : desc(column),
    desc(reviews.createdAt),
  ];
}

export async function listReviews(
  query: ReviewQuery,
): Promise<{ rows: ReviewRow[]; total: number; pending: number }> {
  await requirePermission("reviews:moderate");
  const [rows, [counted], [waiting]] = await Promise.all([
    reviewSelect()
      .where(reviewWhere(query))
      .orderBy(...reviewOrder(query))
      .limit(query.size)
      .offset((query.page - 1) * query.size),
    db
      .select({ total: count() })
      .from(reviews)
      .innerJoin(products, eq(products.id, reviews.productId))
      .innerJoin(users, eq(users.id, reviews.userId))
      .where(reviewWhere(query)),
    db.select({ total: count() }).from(reviews).where(eq(reviews.status, "PENDING")),
  ]);
  return { rows, total: counted?.total ?? 0, pending: waiting?.total ?? 0 };
}

export async function exportReviews(query: ReviewQuery): Promise<ReviewRow[]> {
  await requirePermission("reviews:moderate");
  return reviewSelect()
    .where(reviewWhere(query))
    .orderBy(...reviewOrder(query))
    .limit(5000);
}
