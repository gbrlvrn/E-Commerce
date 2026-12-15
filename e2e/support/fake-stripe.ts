/**
 * A stand-in for the parts of Stripe's API the store uses, for the end-to-end
 * tests only (the app reaches it through STRIPE_API_BASE, honoured only with a
 * test key: see lib/stripe.ts). Run with `node e2e/support/fake-stripe.ts`.
 *
 * - POST /v1/coupons, GET+POST /v1/customers: just enough to succeed.
 * - POST /v1/checkout/sessions: stores the session with Stripe's totals.
 * - GET /v1/checkout/sessions/:id: returns it with line items expanded.
 * - GET /pay/:id: the "hosted payment page"; its Pay button marks the session
 *   paid, as a customer paying with 4242 4242 4242 4242 would.
 * - GET /__sessions/:id: the raw session, for the test to build its webhook.
 *
 * It never sends webhooks itself: the test signs and posts the event, so the
 * webhook path is exercised explicitly.
 */
import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

type Json = Record<string, unknown>;

const port = Number(process.env.FAKE_STRIPE_PORT ?? 12_111);
const sessions = new Map<string, Json>();
const coupons = new Map<string, number>();

const id = (prefix: string) => `${prefix}_${randomBytes(12).toString("hex")}`;

/** Stripe's form encoding (`a[b][0][c]=1`) back into nested objects and arrays. */
function parseForm(body: string): Json {
  const root: Json = {};
  for (const [rawKey, value] of new URLSearchParams(body)) {
    const path = rawKey.split(/\[|\]\[|\]/).filter((part) => part !== "");
    let node: Record<string, unknown> | unknown[] = root;
    path.forEach((part, index) => {
      const last = index === path.length - 1;
      const key = Array.isArray(node) ? Number(part) : part;
      const container = node as Record<string | number, unknown>;
      if (last) {
        container[key] = value;
        return;
      }
      if (container[key] === undefined) container[key] = /^\d+$/.test(path[index + 1] ?? "") ? [] : {};
      node = container[key] as Record<string, unknown> | unknown[];
    });
  }
  return root;
}

function send(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

function notFound(response: ServerResponse, what: string) {
  send(response, 404, { error: { type: "invalid_request_error", message: `No such ${what}` } });
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

interface LineParam {
  quantity: string;
  price_data: { unit_amount: string; product_data: { name: string; metadata?: Record<string, string> } };
}

function createSession(params: Json): Json {
  const lines = (params.line_items as LineParam[] | undefined) ?? [];
  const subtotal = lines.reduce(
    (sum, line) => sum + Number(line.price_data.unit_amount) * Number(line.quantity),
    0,
  );
  const shippingOption = (params.shipping_options as Json[] | undefined)?.[0]?.shipping_rate_data as
    { fixed_amount: { amount: string } } | undefined;
  const shipping = Number(shippingOption?.fixed_amount.amount ?? 0);
  const couponId = ((params.discounts as Json[] | undefined)?.[0]?.coupon as string | undefined) ?? null;
  const discount = couponId ? (coupons.get(couponId) ?? 0) : 0;
  const sessionId = id("cs_test");
  const session: Json = {
    id: sessionId,
    object: "checkout.session",
    mode: "payment",
    status: "open",
    payment_status: "unpaid",
    currency: "php",
    url: `http://localhost:${port}/pay/${sessionId}`,
    success_url: String(params.success_url).replace("{CHECKOUT_SESSION_ID}", sessionId),
    cancel_url: params.cancel_url,
    customer_email: params.customer_email ?? null,
    customer: params.customer ?? null,
    client_reference_id: params.client_reference_id ?? null,
    metadata: params.metadata ?? {},
    amount_subtotal: subtotal,
    amount_total: subtotal - discount + shipping,
    total_details: { amount_discount: discount, amount_shipping: shipping, amount_tax: 0 },
    payment_intent: null,
    customer_details: null,
    collected_information: null,
    line_items: {
      object: "list",
      has_more: false,
      data: lines.map((line) => ({
        object: "item",
        id: id("li"),
        quantity: Number(line.quantity),
        description: line.price_data.product_data.name,
        price: {
          object: "price",
          id: id("price"),
          unit_amount: Number(line.price_data.unit_amount),
          currency: "php",
          product: {
            object: "product",
            id: id("prod"),
            name: line.price_data.product_data.name,
            metadata: line.price_data.product_data.metadata ?? {},
          },
        },
      })),
    },
  };
  sessions.set(sessionId, session);
  return session;
}

function markPaid(session: Json) {
  session.status = "complete";
  session.payment_status = "paid";
  session.payment_intent = id("pi");
  session.customer_details = {
    email: session.customer_email ?? "guest.e2e@example.com",
    name: "E2E Shopper",
    phone: "+639171234567",
  };
  session.collected_information = {
    shipping_details: {
      name: "E2E Shopper",
      address: {
        line1: "12 Mapagmahal Street",
        line2: null,
        city: "Quezon City",
        state: "Metro Manila",
        postal_code: "1101",
        country: "PH",
      },
    },
  };
}

function payPage(session: Json): string {
  const total = (Number(session.amount_total) / 100).toFixed(2);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Fake Stripe Checkout</title></head>
<body><main><h1>Fake Stripe Checkout</h1><p>Total ₱${total}</p>
<form method="post"><button type="submit">Pay ₱${total}</button></form>
<p><a href="${String(session.cancel_url)}">Back to the store</a></p></main></body></html>`;
}

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://localhost:${port}`);
  const [, first, second, third] = url.pathname.split("/");
  try {
    if (request.method === "POST" && url.pathname === "/v1/coupons") {
      const params = parseForm(await readBody(request));
      const couponId = id("co");
      coupons.set(couponId, Number(params.amount_off ?? 0));
      return send(response, 200, { id: couponId, object: "coupon", amount_off: Number(params.amount_off) });
    }
    if (url.pathname === "/v1/customers" && request.method === "GET") {
      return send(response, 200, { object: "list", data: [], has_more: false, url: "/v1/customers" });
    }
    if (first === "v1" && second === "customers" && request.method === "POST") {
      const params = parseForm(await readBody(request));
      return send(response, 200, { id: third ?? id("cus"), object: "customer", email: params.email ?? null });
    }
    if (url.pathname === "/v1/checkout/sessions" && request.method === "POST") {
      const { line_items: _omitted, ...session } = createSession(parseForm(await readBody(request)));
      return send(response, 200, session);
    }
    if (first === "v1" && second === "checkout" && request.method === "GET") {
      const sessionId = url.pathname.split("/")[4] ?? "";
      const session = sessions.get(sessionId);
      return session ? send(response, 200, session) : notFound(response, `checkout.session: ${sessionId}`);
    }
    if (first === "pay" && second) {
      const session = sessions.get(second);
      if (!session) return notFound(response, "payment page");
      if (request.method === "POST") markPaid(session);
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return response.end(
        request.method === "POST"
          ? `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Paid</title></head><body><main><h1>Payment complete</h1></main></body></html>`
          : payPage(session),
      );
    }
    if (first === "__sessions" && second) {
      const session = sessions.get(second);
      return session ? send(response, 200, session) : notFound(response, "session");
    }
    return notFound(response, `route ${request.method} ${url.pathname}`);
  } catch (error) {
    return send(response, 500, { error: { type: "api_error", message: String(error) } });
  }
}).listen(port, () => {
  process.stdout.write(`[fake-stripe] listening on http://localhost:${port}\n`);
});
