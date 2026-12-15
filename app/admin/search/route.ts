import { NextResponse } from "next/server";

import { searchPalette } from "@/features/admin/palette/search";
import { can } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";
import { rateLimit, retryMessage } from "@/lib/rate-limit";

/** Server search for the ⌘K palette. Staff only, rate limited, never cached. */
export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to search." }, { status: 401 });
  if (!can(user.role, "admin:access")) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const limit = await rateLimit("palette", user.id);
  if (!limit.success) {
    return NextResponse.json(
      { error: retryMessage(limit.retryAfter) },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const results = await searchPalette(query, user.role);
  return NextResponse.json(results, { headers: { "Cache-Control": "private, no-store" } });
}
