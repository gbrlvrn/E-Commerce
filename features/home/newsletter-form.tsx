"use client";

import { CircleCheck } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { subscribeToNewsletter } from "@/features/catalog/actions";
import { useZodForm } from "@/lib/forms";
import { transitions } from "@/lib/motion";
import { newsletterSchema } from "@/lib/validations/catalog";

export function NewsletterForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(newsletterSchema, { defaultValues: { email: "", website: "" } });

  return (
    <AnimatePresence mode="wait" initial={false}>
      {subscribed ? (
        <m.div
          key="done"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitions.base}
          role="status"
          className="flex items-start gap-3"
        >
          <CircleCheck
            aria-hidden="true"
            size={24}
            strokeWidth={1.5}
            className="mt-px shrink-0 text-success"
          />
          <p className="text-base">
            You’re on the list. The next letter goes to <strong className="font-medium">{subscribed}</strong>{" "}
            when a new batch comes out of the kiln.
          </p>
        </m.div>
      ) : (
        <m.form
          key="form"
          exit={{ opacity: 0 }}
          transition={transitions.fast}
          noValidate
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(async (values) => {
            setServerError(null);
            const result = await subscribeToNewsletter(values, "home");
            if (result.ok) {
              setSubscribed(result.data.email);
              return;
            }
            if (result.fieldErrors?.email?.[0]) setError("email", { message: result.fieldErrors.email[0] });
            else setServerError(result.error);
          })}
        >
          {serverError ? <FormAlert>{serverError}</FormAlert> : null}
          {/* Honeypot: hidden from people, filled in by bots. */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="sr-only"
            {...register("website")}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field label="Email" error={errors.email?.message} className="flex-1" hideLabel>
              {(control) => (
                <Input
                  {...control}
                  {...register("email")}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                />
              )}
            </Field>
            <Button type="submit" loading={isSubmitting}>
              Subscribe
            </Button>
          </div>
          <p className="text-sm text-ink-muted">One email a month at most. Unsubscribe from any letter.</p>
        </m.form>
      )}
    </AnimatePresence>
  );
}
