/** Pure helpers for the anonymous visitor id, shared by the beacon route and server code. */

export const VISITOR_COOKIE = "nc_vid";
export const VISITOR_MAX_AGE = 60 * 60 * 24 * 365;

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isVisitorId(value: string | undefined): value is string {
  return value !== undefined && uuid.test(value);
}

/** Global Privacy Control or Do Not Track: the visitor asked not to be counted. */
export function optedOut(headers: Headers): boolean {
  return headers.get("sec-gpc") === "1" || headers.get("dnt") === "1";
}

const botPattern =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|quora link|whatsapp|headless|lighthouse|pagespeed|curl|wget|python-requests|httpclient/i;

/** Crawlers, link unfurlers and test runners aren't visitors. */
export function isBot(userAgent: string | null): boolean {
  return !userAgent || botPattern.test(userAgent);
}
