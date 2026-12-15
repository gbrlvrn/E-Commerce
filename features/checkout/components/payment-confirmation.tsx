"use client";

import { CircleCheck, Clock } from "lucide-react";
import { m } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCartStore } from "@/features/cart/store";
import { transitions } from "@/lib/motion";

import { confirmCheckout } from "../actions";

const POLL_MS = 2_000;
const GIVE_UP_MS = 30_000;

type View =
  { kind: "waiting" } | { kind: "confirmed"; orderNumber: string } | { kind: "slow" } | { kind: "invalid" };

/**
 * Asks the server every two seconds whether the order exists yet, for up to
 * thirty seconds. Once it does, the cart badge is emptied locally to match the
 * server, which cleared the cart when it created the order.
 */
export function PaymentConfirmation({ sessionId, signedIn }: { sessionId: string; signedIn: boolean }) {
  const [view, setView] = useState<View>({ kind: "waiting" });
  const setCart = useCartStore((state) => state.setCart);
  const cart = useCartStore((state) => state.cart);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const started = Date.now();
    const poll = async () => {
      const result = await confirmCheckout(sessionId);
      if (cancelled) return;
      if (result.status === "confirmed")
        return setView({ kind: "confirmed", orderNumber: result.orderNumber });
      if (result.status === "invalid") return setView({ kind: "invalid" });
      if (Date.now() - started >= GIVE_UP_MS) return setView({ kind: "slow" });
      timer = window.setTimeout(() => void poll(), POLL_MS);
    };
    void poll();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sessionId]);

  useEffect(() => {
    if (view.kind !== "confirmed" || !cart || cart.lines.length === 0) return;
    setCart({
      ...cart,
      lines: [],
      discount: null,
      discountError: null,
      notices: [],
      totals: {
        ...cart.totals,
        itemCount: 0,
        subtotalCents: 0,
        discountCents: 0,
        shippingCents: 0,
        taxCents: 0,
        totalCents: 0,
        freeShippingRemainingCents: cart.shipping.freeShippingThresholdCents,
      },
    });
  }, [view.kind, cart, setCart]);

  if (view.kind === "waiting") {
    return (
      <div role="status" className="flex flex-col items-center gap-4 py-16 text-center">
        <Spinner size={24} />
        <h1 className="font-display text-2xl">Confirming your payment…</h1>
        <p className="max-w-[44ch] text-sm text-ink-muted">
          This usually takes a few seconds. Please keep this page open.
        </p>
      </div>
    );
  }

  if (view.kind === "confirmed") {
    return (
      <m.div
        role="status"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transitions.slow}
        className="flex flex-col items-center gap-4 py-16 text-center"
      >
        <CircleCheck aria-hidden="true" size={40} strokeWidth={1.25} className="text-success" />
        <h1 className="font-display text-3xl">Thank you. Your order is in.</h1>
        <p className="max-w-[48ch] text-base text-ink-muted">
          Order <strong className="font-medium text-ink">{view.orderNumber}</strong> is confirmed. We’ve
          emailed you a receipt, and we’ll send tracking as soon as it ships.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {signedIn ? (
            <Button asChild variant="primary">
              <Link href={`/account/orders/${view.orderNumber}`}>View order</Link>
            </Button>
          ) : null}
          <Button asChild variant={signedIn ? "secondary" : "primary"}>
            <Link href="/shop">Keep browsing</Link>
          </Button>
        </div>
      </m.div>
    );
  }

  return (
    <div role="status" className="flex flex-col items-center gap-4 py-16 text-center">
      <Clock aria-hidden="true" size={40} strokeWidth={1.25} className="text-ink-muted" />
      <h1 className="font-display text-2xl">
        {view.kind === "slow" ? "Your payment is still being confirmed" : "We couldn’t find that checkout"}
      </h1>
      <p className="max-w-[52ch] text-sm text-ink-muted">
        {view.kind === "slow"
          ? "Stripe is taking longer than usual. If your payment went through, your confirmation email will arrive shortly. You won’t be charged twice."
          : "The link may be incomplete. If you paid, check your email for a confirmation."}
      </p>
      <Button asChild variant="secondary">
        <Link href="/">Back to the shop</Link>
      </Button>
    </div>
  );
}
