import { getCookieCache, getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

import { can, isRole } from "@/lib/auth/permissions";

/**
 * Optimistic gate, before anything renders:
 * - No session cookie on /admin or /account → sign in, then come back.
 * - On /admin, Better Auth's signed session cache (refreshed every 5 minutes)
 *   says the user isn't staff → the 403 page, with a 403 status.
 *
 * Both are shortcuts, not the rule. The authoritative checks run on the
 * server in the admin layout and in every data function and Server Action
 * (lib/auth/session.ts). A missing or expired cache simply falls through.
 */
export async function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }

  if (request.nextUrl.pathname.startsWith("/admin")) {
    const cached = await getCookieCache(request, { isSecure: process.env.NODE_ENV === "production" });
    const role: unknown = cached?.user.role;
    if (cached && !can(isRole(role) ? role : null, "admin:access")) {
      return NextResponse.rewrite(new URL("/forbidden", request.url), { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
