"use client";

import Link from "next/link";
import { useState } from "react";
import { useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { PasswordInput, PasswordStrengthMeter } from "@/components/ui/password-input";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { useZodForm } from "@/lib/forms";
import { resetPasswordFormSchema } from "@/lib/validations/auth";

import { FormAlert } from "@/components/ui/form-alert";

export function ResetPasswordForm({ token }: { token: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useZodForm(resetPasswordFormSchema, { defaultValues: { newPassword: "", confirmPassword: "" } });
  const newPassword = useWatch({ control, name: "newPassword" });

  if (done) {
    return (
      <div className="flex flex-col gap-6">
        <FormAlert tone="success">
          Your password has been changed and you’ve been signed out on every device. Sign in with your new
          password.
        </FormAlert>
        <Button asChild size="lg" className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={handleSubmit(async (values) => {
        setServerError(null);
        const { error } = await authClient.resetPassword({ newPassword: values.newPassword, token });
        if (error) {
          setServerError(authErrorMessage(error));
          return;
        }
        setDone(true);
      })}
    >
      {serverError ? (
        <FormAlert>
          {serverError}{" "}
          <Link href="/forgot-password" className="underline underline-offset-4">
            Request a new link
          </Link>
        </FormAlert>
      ) : null}

      <Field
        label="New password"
        error={errors.newPassword?.message}
        description="At least 8 characters, with a letter and a number."
        required
      >
        {(control) => (
          <div className="flex flex-col gap-2">
            <PasswordInput {...control} {...register("newPassword")} autoComplete="new-password" />
            <PasswordStrengthMeter password={newPassword} />
          </div>
        )}
      </Field>

      <Field label="Confirm new password" error={errors.confirmPassword?.message} required>
        {(control) => (
          <PasswordInput {...control} {...register("confirmPassword")} autoComplete="new-password" />
        )}
      </Field>

      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        Change password
      </Button>
    </form>
  );
}
