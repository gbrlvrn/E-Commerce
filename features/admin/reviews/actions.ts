"use server";

import { inArray } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import { db } from "@/db/client";
import { products, reviews } from "@/db/schema";
import { catalogTags } from "@/features/catalog/cache";
import { fail, ok, type Result } from "@/lib/result";

import { recordAudit } from "../audit";
import { adminActor } from "../guard";

const moderationSchema = z.object({
  ids: z
    .array(z.uuid())
    .min(1, "Select at least one review.")
    .max(100, "Moderate up to 100 reviews at a time."),
  status: z.enum(["APPROVED", "REJECTED"]),
});

/**
 * Approves or rejects reviews. Ratings are worked out from approved reviews
 * when the catalog is read, so the product's cached pages are refreshed
 * whenever a review joins or leaves the approved set.
 */
export async function moderateReviews(input: {
  ids: string[];
  status: "APPROVED" | "REJECTED";
}): Promise<Result<{ changed: number }>> {
  const actor = await adminActor("reviews:moderate");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = moderationSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Select at least one review.");
  const { ids, status } = parsed.data;

  const { changed, published } = await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: reviews.id, status: reviews.status, productId: reviews.productId })
      .from(reviews)
      .where(inArray(reviews.id, ids))
      .for("update");
    const toChange = rows.filter((row) => row.status !== status);
    if (toChange.length === 0) return { changed: 0, published: [] };
    await tx
      .update(reviews)
      .set({ status, moderatedAt: new Date(), moderatedById: actor.user.id })
      .where(
        inArray(
          reviews.id,
          toChange.map((row) => row.id),
        ),
      );
    await recordAudit(
      tx,
      actor.user,
      toChange.map((row) => ({
        action: status === "APPROVED" ? "review.approved" : "review.rejected",
        entityType: "review" as const,
        entityId: row.id,
        before: { status: row.status },
        after: { status },
      })),
    );
    // Only approved reviews are public, so only changes into or out of APPROVED touch the store.
    return {
      changed: toChange.length,
      published: toChange.filter((row) => row.status === "APPROVED" || status === "APPROVED"),
    };
  });

  if (published.length > 0) {
    const productIds = [...new Set(published.map((row) => row.productId))];
    const slugs = await db
      .select({ slug: products.slug })
      .from(products)
      .where(inArray(products.id, productIds));
    for (const productId of productIds) revalidateTag(catalogTags.reviews(productId), "max");
    for (const { slug } of slugs) revalidateTag(catalogTags.product(slug), "max");
    revalidateTag(catalogTags.catalog, "max");
  }
  revalidatePath("/admin/reviews");
  return ok({ changed });
}
