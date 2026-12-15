"use client";

import { useState } from "react";

import { FormAlert } from "@/components/ui/form-alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useZodForm } from "@/lib/forms";
import { stockNotificationSchema } from "@/lib/validations/catalog";

import { requestStockNotification } from "../../actions";

export function NotifyMeForm({ variantId, variantTitle }: { variantId: string; variantTitle: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(stockNotificationSchema, { defaultValues: { variantId, email: "", website: "" } });

  if (savedFor) {
    return (
      <FormAlert tone="success">
        We’ll email <strong className="font-medium">{savedFor}</strong> once when {variantTitle} is back. No
        other emails.
      </FormAlert>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4 rounded-md border border-border p-4"
      onSubmit={handleSubmit(async (values) => {
        setServerError(null);
        const result = await requestStockNotification(values);
        if (result.ok) {
          setSavedFor(result.data.email);
          return;
        }
        if (result.fieldErrors?.email?.[0]) setError("email", { message: result.fieldErrors.email[0] });
        else setServerError(result.error);
      })}
    >
      <div className="flex flex-col gap-1">
        <p className="text-base font-medium">Email me when it’s back</p>
        <p className="text-sm text-ink-muted">
          {variantTitle} is sold out. We fire a new batch every few weeks.
        </p>
      </div>
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}
      <input type="hidden" {...register("variantId")} />
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="sr-only"
        {...register("website")}
      />
      <Field label="Email" error={errors.email?.message} required>
        {(control) => (
          <Input {...control} {...register("email")} type="email" autoComplete="email" inputMode="email" />
        )}
      </Field>
      <Button type="submit" variant="secondary" loading={isSubmitting}>
        Notify me
      </Button>
    </form>
  );
}
