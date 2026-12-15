import "server-only";

import { cookies } from "next/headers";

import { getCurrentUser } from "@/lib/auth/session";

import { isBot, isVisitorId, optedOut, VISITOR_COOKIE } from "./visitor";

/**
 * Should this request be counted? "skip" for visitors who opted out, bots,
 * cross-site requests and staff browsing the shop; otherwise the existing
 * visitor id, or null when there isn't one yet.
 */
export async function visitorDecision(
  requestHeaders: Headers,
): Promise<"skip" | { visitorId: string | null }> {
  if (optedOut(requestHeaders) || isBot(requestHeaders.get("user-agent"))) return "skip";
  if (requestHeaders.get("sec-fetch-site") === "cross-site") return "skip";
  const user = await getCurrentUser();
  if (user && user.role !== "CUSTOMER") return "skip";
  const existing = (await cookies()).get(VISITOR_COOKIE)?.value;
  return { visitorId: isVisitorId(existing) ? existing : null };
}
