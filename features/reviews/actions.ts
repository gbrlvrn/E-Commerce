"use server";

import { and, eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";

import { db } from "@/db/client";
import { reviews } from "@/db/schema";
import { fail, ok, type Result } from "@/lib/result";
import { type ReviewInput, reviewSchema } from "@/lib/validations/review";

import { accountActor } from "../account/guard";
import { catalogTags } from "../catalog/cache";
import type { ExistingReview } from "./eligibility";
import { getReviewEligibility } from "./queries";

type ReviewField = "rating" | "title" | "body";

/**
 * Writes or edits the customer's review of a product. The server decides
 * eligibility (a delivered order containing it), never the form. Every new or
 * edited review goes to moderation before it is shown.
 */
export async function submitReview(input: ReviewInput): Promise<Result<ExistingReview, ReviewField>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<ReviewField, string[]>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "rating" || field === "title" || field === "body")
        (fieldErrors[field] ??= []).push(issue.message);
    }
    return fail("Check the highlighted fields.", fieldErrors);
  }
  const { productId, rating, title, body } = parsed.data;

  const eligibility = await getReviewEligibility(actor.user, productId);
  switch (eligibility.kind) {
    case "signed-out":
      return fail("Sign in to write a review.");
    case "not-purchased":
      return fail("Only customers who bought this piece can review it.");
    case "awaiting-delivery":
      return fail("You can review this piece once your order has been delivered.");
    case "can-review": {
      const [created] = await db
        .insert(reviews)
        .values({
          productId,
          userId: actor.user.id,
          orderId: eligibility.orderId,
          rating,
          title,
          body,
          status: "PENDING",
          verifiedPurchase: true,
        })
        // Two tabs submitting at once: the unique (product, user) index keeps one.
        .onConflictDoNothing()
        .returning({ id: reviews.id });
      if (!created) return fail("You’ve already reviewed this piece. Refresh to edit your review.");
      return ok({ id: created.id, rating, title, body, status: "PENDING" });
    }
    case "reviewed": {
      await db
        .update(reviews)
        .set({
          rating,
          title,
          body,
          status: "PENDING",
          moderatedAt: null,
          moderatedById: null,
          updatedAt: new Date(),
        })
        .where(and(eq(reviews.id, eligibility.review.id), eq(reviews.userId, actor.user.id)));
      if (eligibility.review.status === "APPROVED") {
        // The published version comes down until the edit is approved.
        revalidateTag(catalogTags.reviews(productId), "max");
        revalidateTag(catalogTags.catalog, "max");
      }
      return ok({ id: eligibility.review.id, rating, title, body, status: "PENDING" });
    }
  }
}
