import "server-only";

import { headers } from "next/headers";

import { db, type Transaction } from "@/db/client";
import { analyticsEvents } from "@/db/schema";
import { visitorDecision } from "./request";

export type AnalyticsEventType = (typeof analyticsEvents.$inferInsert)["type"];

interface EventInput {
  visitorId: string;
  type: AnalyticsEventType;
  productId?: string | null;
  orderId?: string | null;
}

/**
 * Records one funnel step. Repeats on the same day are ignored by the unique
 * constraint, and analytics never breaks the action that triggered it.
 */
export async function recordEvent(input: EventInput, executor: typeof db | Transaction = db): Promise<void> {
  try {
    await executor
      .insert(analyticsEvents)
      .values({
        visitorId: input.visitorId,
        type: input.type,
        productId: input.productId ?? null,
        orderId: input.orderId ?? null,
      })
      .onConflictDoNothing();
  } catch (error) {
    console.error("[analytics] event not recorded", input.type, error);
  }
}

/** The current request's visitor id, when it has one and should be counted. Server Actions never issue the cookie; the beacon does. */
export async function countableVisitor(): Promise<string | null> {
  const decision = await visitorDecision(await headers());
  return decision === "skip" ? null : decision.visitorId;
}

/** Records a step for the current request's visitor, if they're countable. */
export async function trackCurrentVisitor(type: AnalyticsEventType, productId?: string): Promise<void> {
  const visitorId = await countableVisitor();
  if (visitorId) await recordEvent({ visitorId, type, productId });
}
