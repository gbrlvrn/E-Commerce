import { describe, expect, it } from "vitest";

import { type ExistingReview, reviewEligibility } from "./eligibility";
import { reviewSchema } from "@/lib/validations/review";

const review: ExistingReview = {
  id: "r1",
  rating: 5,
  title: "Lovely",
  body: "x".repeat(20),
  status: "PENDING",
};
const base = { signedIn: true, deliveredOrderId: null, hasUndeliveredOrder: false, existing: null };

describe("reviewEligibility", () => {
  it("asks guests to sign in", () => {
    expect(reviewEligibility({ ...base, signedIn: false, deliveredOrderId: "o1" }).kind).toBe("signed-out");
  });

  it("only opens reviews for a delivered purchase", () => {
    expect(reviewEligibility(base).kind).toBe("not-purchased");
    expect(reviewEligibility({ ...base, hasUndeliveredOrder: true }).kind).toBe("awaiting-delivery");
    expect(reviewEligibility({ ...base, deliveredOrderId: "o1" })).toEqual({
      kind: "can-review",
      orderId: "o1",
    });
  });

  it("returns the customer's own review once they've written one", () => {
    expect(reviewEligibility({ ...base, deliveredOrderId: "o1", existing: review })).toEqual({
      kind: "reviewed",
      orderId: "o1",
      review,
    });
  });
});

describe("reviewSchema", () => {
  const valid = {
    productId: "8f1f0c5e-3b8e-4d7a-9d2c-1a2b3c4d5e6f",
    rating: 4,
    title: "  Good   mug ",
    body: "Holds heat well and feels great.",
  };

  it("normalises the title", () => {
    expect(reviewSchema.parse(valid).title).toBe("Good mug");
  });

  it("enforces the spec's limits", () => {
    const result = reviewSchema.safeParse({ ...valid, rating: 6, title: "ok", body: "too short" });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["rating", "title", "body"]);
  });
});
