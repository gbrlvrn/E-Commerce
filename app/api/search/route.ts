import { NextResponse } from "next/server";

import { searchProducts } from "@/features/catalog/queries";
import { clientIp, rateLimit, retryMessage } from "@/lib/rate-limit";
import { searchQuerySchema } from "@/lib/validations/catalog";

/** Instant results for the search overlay. Rate limited per IP. */
export async function GET(request: Request) {
  const limit = await rateLimit("search", clientIp(request.headers));
  if (!limit.success) {
    return NextResponse.json(
      { error: retryMessage(limit.retryAfter) },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const query = searchQuerySchema.parse(new URL(request.url).searchParams.get("q") ?? "");
  const hits = await searchProducts(query, 6);
  return NextResponse.json({ query, hits }, { headers: { "Cache-Control": "no-store" } });
}
