"use client";

import { Lock } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";

import { type CheckoutState, startCheckout } from "../actions";

/**
 * Posts to the checkout Server Action. Works without JavaScript too: the form
 * submits normally and the action redirects to Stripe.
 */
export function PayButton({ attempt, disabled }: { attempt: string; disabled?: boolean }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, { error: null });
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="attempt" value={attempt} />
      {state.error ? <FormAlert>{state.error}</FormAlert> : null}
      <Button type="submit" variant="accent" size="lg" loading={pending} disabled={disabled}>
        <Lock aria-hidden="true" size={16} strokeWidth={1.5} /> Continue to payment
      </Button>
    </form>
  );
}
