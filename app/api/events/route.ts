import { cookies } from "next/headers";
import { z } from "zod";

import { visitorDecision } from "@/features/analytics/request";
import { recordEvent } from "@/features/analytics/track";
import { VISITOR_COOKIE, VISITOR_MAX_AGE } from "@/features/analytics/visitor";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const bodySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("VISIT") }),
  z.object({ type: z.literal("PRODUCT_VIEW"), productId: z.uuid() }),
]);

/**
 * The storefront's analytics beacon: a visit, or a product view. Always
 * answers 204 so the page never waits on or reacts to analytics.
 */
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  const decision = await visitorDecision(request.headers);
  if (decision === "skip") return done;

  const limit = await rateLimit("events", clientIp(request.headers));
  if (!limit.success) return done;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return done;
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return done;

  let visitorId = decision.visitorId;
  if (!visitorId) {
    visitorId = crypto.randomUUID();
    (await cookies()).set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: VISITOR_MAX_AGE,
    });
  }

  await recordEvent({
    visitorId,
    type: parsed.data.type,
    productId: parsed.data.type === "PRODUCT_VIEW" ? parsed.data.productId : null,
  });
  return done;
}
