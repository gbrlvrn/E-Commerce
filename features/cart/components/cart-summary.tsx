"use client";

import { ArrowRight, Tag, Truck, X } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { type FormEvent, type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { CartView } from "../types";
import { useCartActions } from "../use-cart";
import { AnimatedMoney } from "./animated-money";

export function FreeShippingProgress({ cart }: { cart: CartView }) {
  const reduceMotion = useReducedMotion();
  const { freeShippingRemainingCents } = cart.totals;
  const threshold = cart.shipping.freeShippingThresholdCents;
  const progress = Math.min(1, (threshold - freeShippingRemainingCents) / threshold);
  const unlocked = freeShippingRemainingCents === 0;

  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-2 text-sm text-ink" role="status">
        <Truck
          aria-hidden="true"
          size={16}
          strokeWidth={1.5}
          className={unlocked ? "text-success" : "text-ink-muted"}
        />
        {unlocked ? (
          "Your order ships free."
        ) : (
          <span>
            Spend <span className="font-medium tabular">{formatMoney(freeShippingRemainingCents)}</span> more
            for free shipping.
          </span>
        )}
      </p>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-surface-muted">
        <m.div
          className={cn("h-full origin-left rounded-full", unlocked ? "bg-success" : "bg-ink")}
          initial={false}
          animate={{ scaleX: progress }}
          transition={reduceMotion ? { duration: 0 } : transitions.slow}
        />
      </div>
    </div>
  );
}

function DiscountForm({ cart }: { cart: CartView }) {
  const { applyCode, removeCode } = useCartActions();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (cart.discount) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-sm border border-border px-3 py-2">
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <Tag aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0 text-success" />
          <span className="font-medium">{cart.discount.code}</span>
          <span className="truncate text-ink-muted">{cart.discount.description}</span>
        </p>
        <button
          type="button"
          onClick={() => void removeCode()}
          className="inline-flex size-8 shrink-0 press items-center justify-center rounded-sm text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring"
        >
          <X aria-hidden="true" size={16} strokeWidth={1.5} />
          <span className="sr-only">Remove code {cart.discount.code}</span>
        </button>
      </div>
    );
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (code.trim() === "") {
      setError("Enter a discount code");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await applyCode(code);
    setBusy(false);
    if (result.ok) setCode("");
    else setError(result.fieldErrors?.code?.[0] ?? result.error);
  };

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <Field label="Discount code" hideLabel error={error ?? cart.discountError ?? undefined}>
        {(control) => (
          <div className="flex gap-2">
            <Input
              {...control}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Discount code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="flex-1 uppercase placeholder:normal-case"
            />
            <Button type="submit" variant="secondary" loading={busy}>
              Apply
            </Button>
          </div>
        )}
      </Field>
    </form>
  );
}

function Row({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4",
        strong ? "text-base font-medium" : "text-sm",
      )}
    >
      <dt className={strong ? "text-ink" : "text-ink-muted"}>{label}</dt>
      <dd className="text-ink tabular">{children}</dd>
    </div>
  );
}

interface CartSummaryProps {
  cart: CartView;
  onCheckout?: () => void;
  className?: string;
}

export function CartSummary({ cart, onCheckout, className }: CartSummaryProps) {
  const { totals } = cart;
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <DiscountForm cart={cart} />
      <dl className="flex flex-col gap-2">
        <Row label="Subtotal">
          <AnimatedMoney cents={totals.subtotalCents} />
        </Row>
        {cart.discount ? (
          <Row label={`Discount (${cart.discount.code})`}>
            <span className="text-success">−{formatMoney(totals.discountCents)}</span>
          </Row>
        ) : null}
        <Row label="Shipping">{totals.shippingCents === 0 ? "Free" : formatMoney(totals.shippingCents)}</Row>
        <Row label="Total" strong>
          <AnimatedMoney cents={totals.totalCents} />
        </Row>
      </dl>
      <p className="text-xs text-ink-muted">
        Includes <span className="tabular">{formatMoney(totals.taxCents)}</span> VAT. Shipping to the
        Philippines only.
      </p>
      <Button asChild variant="accent" size="lg">
        <Link href="/checkout" onClick={onCheckout}>
          Check out <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
        </Link>
      </Button>
    </div>
  );
}
