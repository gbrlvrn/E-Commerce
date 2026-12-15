"use server";

import { createHash } from "node:crypto";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { env, isServiceConfigured } from "@/lib/env";
import { clientIp, rateLimit, retryMessage } from "@/lib/rate-limit";
import { getStripe, type Stripe } from "@/lib/stripe";

import { getDefaultAddress } from "../account/queries";
import { countableVisitor, recordEvent } from "../analytics/track";
import { clearGuestCookies, priceStoredCart, readCart, writeCart } from "../cart/server";
import { sessionMetadataKeys } from "./order-from-session";
import { fulfilCheckoutSession } from "./fulfil";
import { stripeCustomerFor } from "./stripe-customer";

export interface CheckoutState {
  error: string | null;
}

const attemptSchema = z.uuid();
/** Stripe allows 30 minutes to 24 hours; a little over 30 leaves room for clock skew. */
const SESSION_MINUTES = 31;

/**
 * "Continue to payment". Prices the cart again from the database, rechecks
 * stock and the discount, then creates a Stripe Checkout Session and sends the
 * customer there. Nothing the browser sends is trusted except the attempt id,
 * which only makes a double click reuse the same session.
 */
export async function startCheckout(_previous: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const limit = await rateLimit("checkout", clientIp(await headers()));
  if (!limit.success) return { error: retryMessage(limit.retryAfter) };

  if (!isServiceConfigured("stripe")) {
    return {
      error:
        "Payments aren’t switched on in this environment yet. Add Stripe test keys to .env.local to try checkout.",
    };
  }
  const attempt = attemptSchema.safeParse(formData.get("attempt"));
  if (!attempt.success) return { error: "Refresh the page and try again." };

  const stored = await readCart();
  const priced = await priceStoredCart(stored);
  if (priced.pricingLines.length === 0) return { error: "Your cart is empty." };
  if (priced.view.notices.length > 0) {
    // Stock changed since the cart was shown: save the corrected cart and let them look before paying.
    await writeCart(stored.user, priced.lines, stored.discountCode);
    if (stored.user && stored.pendingGuestLines.length > 0) await clearGuestCookies();
    return { error: priced.view.notices.map((notice) => notice.message).join(" ") };
  }
  if (priced.view.discountError) return { error: priced.view.discountError };

  const { totals, discount } = priced.view;
  const visitorId = await countableVisitor();
  const stripe = getStripe();
  // The same attempt and cart always produce the same key and parameters, so a
  // repeat request within the minute returns the session Stripe already made.
  const minute = Math.floor(Date.now() / 60_000);
  const key = createHash("sha256")
    .update(JSON.stringify([attempt.data, priced.lines, discount?.code ?? null, totals.totalCents, minute]))
    .digest("hex");

  let coupon: string | undefined;
  if (discount && totals.discountCents > 0) {
    const created = await stripe.coupons.create(
      {
        amount_off: totals.discountCents,
        currency: "php",
        duration: "once",
        max_redemptions: 1,
        name: discount.code,
      },
      { idempotencyKey: `${key}:coupon` },
    );
    coupon = created.id;
  }

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = priced.pricingLines.map((line) => {
    const variant = priced.purchasable.get(line.variantId);
    return {
      quantity: line.quantity,
      price_data: {
        currency: "php",
        unit_amount: line.unitPriceCents,
        // Prices include VAT, matching what the customer saw.
        tax_behavior: "inclusive",
        product_data: {
          name: variant?.productName ?? "Nord & Clay piece",
          description: variant?.variantTitle,
          images: variant?.image ? [variant.image.url] : undefined,
          metadata: { variantId: line.variantId },
        },
      },
    };
  });

  // Signed-in shoppers get their default address filled in on Stripe's page.
  const customer = stored.user
    ? await stripeCustomerFor(stripe, stored.user, await getDefaultAddress(stored.user.id))
    : null;

  const origin = env.NEXT_PUBLIC_SITE_URL;
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      line_items: lineItems,
      discounts: coupon ? [{ coupon }] : undefined,
      shipping_address_collection: { allowed_countries: ["PH"] },
      phone_number_collection: { enabled: true },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: totals.shippingCents === 0 ? "Free shipping" : "Standard shipping",
            fixed_amount: { amount: totals.shippingCents, currency: "php" },
            tax_behavior: "inclusive",
            delivery_estimate: {
              minimum: { unit: "business_day", value: 1 },
              maximum: { unit: "business_day", value: 7 },
            },
          },
        },
      ],
      ...(customer
        ? { customer, customer_update: { shipping: "auto" as const, name: "auto" as const } }
        : { customer_email: stored.user?.email }),
      client_reference_id: stored.user?.id,
      metadata: {
        [sessionMetadataKeys.userId]: stored.user?.id ?? "",
        [sessionMetadataKeys.discountId]: priced.discount?.id ?? "",
        [sessionMetadataKeys.discountCode]: discount?.code ?? "",
        [sessionMetadataKeys.visitorId]: visitorId ?? "",
      },
      expires_at: (minute + SESSION_MINUTES) * 60,
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/cancelled`,
      locale: "en",
    },
    { idempotencyKey: key },
  );
  if (!session.url) return { error: "Stripe didn’t return a payment page. Try again in a moment." };
  if (visitorId) await recordEvent({ visitorId, type: "CHECKOUT_STARTED" });
  redirect(session.url);
}

const sessionIdSchema = z.string().regex(/^cs_(test|live)_[A-Za-z0-9]+$/);

export type ConfirmResult =
  { status: "confirmed"; orderNumber: string } | { status: "pending" } | { status: "invalid" };

/**
 * Polled by the success page until the order exists. The webhook normally
 * creates it first; if it hasn't arrived (or isn't set up locally), this
 * fulfils from Stripe directly. Both paths are idempotent.
 */
export async function confirmCheckout(sessionId: string): Promise<ConfirmResult> {
  const limit = await rateLimit("confirm", clientIp(await headers()));
  if (!limit.success) return { status: "pending" };
  const parsed = sessionIdSchema.safeParse(sessionId);
  if (!parsed.success || !isServiceConfigured("stripe")) return { status: "invalid" };

  try {
    const result = await fulfilCheckoutSession(parsed.data);
    if (!result) return { status: "pending" };
    await clearGuestCookies();
    return { status: "confirmed", orderNumber: result.orderNumber };
  } catch (error) {
    console.error("[checkout] confirming session failed", error);
    return { status: "pending" };
  }
}
