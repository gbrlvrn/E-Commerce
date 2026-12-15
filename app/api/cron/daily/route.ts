import { timingSafeEqual } from "node:crypto";

import { runDailyHousekeeping } from "@/features/cron/housekeeping";
import { isServiceConfigured, serviceEnv } from "@/lib/env";

/**
 * Called once a day by Vercel Cron (vercel.json), which sends
 * `Authorization: Bearer $CRON_SECRET`. Anything else gets a 401, so the job
 * can't be triggered from outside.
 */
export async function GET(request: Request) {
  if (!isServiceConfigured("cron")) {
    return Response.json({ error: "CRON_SECRET is not set." }, { status: 503 });
  }
  const expected = Buffer.from(`Bearer ${serviceEnv("cron").CRON_SECRET}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const report = await runDailyHousekeeping(new Date());
    return Response.json(report, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[cron:daily] failed", error);
    return Response.json({ error: "Housekeeping failed." }, { status: 500 });
  }
}
