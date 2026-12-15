import { isServiceConfigured, serviceEnv } from "@/lib/env";
import { getStripe, type Stripe } from "@/lib/stripe";
import { fulfilCheckoutSession } from "@/features/checkout/fulfil";
import { markSessionPaid } from "@/features/checkout/payments";

/**
 * Stripe webhook. The signature is checked against the raw body, so the body
 * is read with request.text() and never parsed first. Stripe retries anything
 * but a 2xx, and fulfilment is idempotent, so a failure here is safe to retry.
 */
export async function POST(request: Request) {
  if (!isServiceConfigured("stripe")) {
    return new Response("Stripe is not configured.", { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing Stripe signature.", { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      signature,
      serviceEnv("stripe").STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return new Response("Invalid signature.", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await fulfilCheckoutSession(event.data.object.id);
        break;
      case "checkout.session.async_payment_succeeded":
        await fulfilCheckoutSession(event.data.object.id);
        await markSessionPaid(event.data.object.id, true);
        break;
      case "checkout.session.async_payment_failed":
        await markSessionPaid(event.data.object.id, false);
        break;
      default:
        // Other events aren't subscribed to; acknowledge so Stripe stops retrying.
        break;
    }
  } catch (error) {
    console.error(`[stripe] handling ${event.type} (${event.id}) failed`, error);
    return new Response("Webhook handler failed.", { status: 500 });
  }
  return Response.json({ received: true });
}
