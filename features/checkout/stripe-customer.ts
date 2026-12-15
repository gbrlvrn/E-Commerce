import "server-only";

import type { SavedAddress } from "@/features/account/limits";
import type { CurrentUser } from "@/lib/auth/session";
import type { Stripe } from "@/lib/stripe";

/**
 * The Stripe Customer for a signed-in shopper, carrying their default address
 * so Checkout opens with it filled in. Found by email, created once. Returns
 * null on any Stripe error: checkout then falls back to just the email, which
 * is how guests check out anyway.
 */
export async function stripeCustomerFor(
  stripe: Stripe,
  user: CurrentUser,
  address: SavedAddress | null,
): Promise<string | null> {
  const details: Stripe.CustomerCreateParams = {
    name: address?.fullName ?? user.name,
    metadata: { userId: user.id },
    ...(address
      ? {
          phone: address.phone,
          shipping: {
            name: address.fullName,
            phone: address.phone,
            address: {
              line1: address.line1,
              line2: address.line2 ?? undefined,
              city: address.city,
              state: address.province,
              postal_code: address.postalCode,
              country: address.country,
            },
          },
        }
      : {}),
  };
  try {
    const existing = await stripe.customers.list({ email: user.email, limit: 1 });
    const found = existing.data[0];
    if (found) {
      await stripe.customers.update(found.id, details);
      return found.id;
    }
    const created = await stripe.customers.create({
      ...details,
      email: user.email,
    } as Stripe.CustomerCreateParams);
    return created.id;
  } catch (error) {
    console.error("[checkout] Couldn't prepare the Stripe customer; continuing with email only", error);
    return null;
  }
}
