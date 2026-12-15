"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput, PasswordStrengthMeter } from "@/components/ui/password-input";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { safeRedirectPath } from "@/lib/auth/permissions";
import { useZodForm } from "@/lib/forms";
import { registerFormSchema, type RegisterFormValues } from "@/lib/validations/auth";

import { FormAlert } from "@/components/ui/form-alert";
import { GoogleButton, OrDivider } from "./google-button";

export function RegisterForm({ next, googleEnabled }: { next?: string; googleEnabled: boolean }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const destination = safeRedirectPath(next, "/account");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useZodForm(registerFormSchema, {
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });
  const password = useWatch({ control, name: "password" });

  async function createAccount(values: RegisterFormValues) {
    setServerError(null);
    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
    });
    if (error) {
      setServerError(authErrorMessage(error));
      return;
    }
    setRedirecting(true);
    router.replace(destination);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      <form noValidate onSubmit={handleSubmit(createAccount)} className="flex flex-col gap-6">
        {serverError ? <FormAlert>{serverError}</FormAlert> : null}

        <Field label="Full name" error={errors.name?.message} required>
          {(control) => <Input {...control} {...register("name")} autoComplete="name" />}
        </Field>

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

        <Field
          label="Password"
          error={errors.password?.message}
          description="At least 8 characters, with a letter and a number."
          required
        >
          {(control) => (
            <div className="flex flex-col gap-2">
              <PasswordInput {...control} {...register("password")} autoComplete="new-password" />
              <PasswordStrengthMeter password={password} />
            </div>
          )}
        </Field>

        <Field label="Confirm password" error={errors.confirmPassword?.message} required>
          {(control) => (
            <PasswordInput {...control} {...register("confirmPassword")} autoComplete="new-password" />
          )}
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting || redirecting}>
          Create account
        </Button>

        {googleEnabled ? (
          <>
            <OrDivider />
            <GoogleButton callbackURL={destination} onError={setServerError} />
          </>
        ) : null}
      </form>

      <p className="text-sm text-ink-muted">
        Already have an account?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
