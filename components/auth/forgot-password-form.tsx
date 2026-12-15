"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { useZodForm } from "@/lib/forms";
import { forgotPasswordSchema } from "@/lib/validations/auth";

import { FormAlert } from "@/components/ui/form-alert";

export function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useZodForm(forgotPasswordSchema, { defaultValues: { email: "" } });

  return (
    <div className="flex flex-col gap-8">
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={handleSubmit(async ({ email }) => {
          setServerError(null);
          setSentTo(null);
          const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
          if (error) {
            setServerError(authErrorMessage(error));
            return;
          }
          setSentTo(email);
        })}
      >
        {serverError ? <FormAlert>{serverError}</FormAlert> : null}
        {sentTo ? (
          // The same message whether or not the account exists, so the form can't be used to find accounts.
          <FormAlert tone="success">
            If there’s an account for <strong className="font-medium">{sentTo}</strong>, a reset link is on
            its way. It works for one hour. Check your spam folder if it hasn’t arrived in a few minutes.
          </FormAlert>
        ) : null}

        <Field label="Email" error={errors.email?.message} required>
          {(control) => (
            <Input
              {...control}
              {...register("email")}
              type="email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
            />
          )}
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {sentTo ? "Send another link" : "Send reset link"}
        </Button>
      </form>

      <p className="text-sm text-ink-muted">
        Remembered it?{" "}
        <Link
          href="/login"
          className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
