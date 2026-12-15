"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { DEMO_PASSWORD, demoAccounts, type DemoAccountKey } from "@/lib/auth/demo";
import { homeFor, isRole, safeRedirectPath } from "@/lib/auth/permissions";
import { useZodForm } from "@/lib/forms";
import { signInSchema, type SignInValues } from "@/lib/validations/auth";

import { FormAlert } from "@/components/ui/form-alert";
import { GoogleButton, OrDivider } from "./google-button";

interface LoginFormProps {
  next?: string;
  googleEnabled: boolean;
}

export function LoginForm({ next, googleEnabled }: LoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  // Stays true after success so buttons keep spinning while the next page loads.
  const [redirecting, setRedirecting] = useState(false);
  const [demoPending, setDemoPending] = useState<DemoAccountKey | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useZodForm(signInSchema, { defaultValues: { email: "", password: "", rememberMe: true } });

  async function signIn(values: SignInValues) {
    setServerError(null);
    const { data, error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
      rememberMe: values.rememberMe ?? true,
    });
    if (error) {
      setServerError(authErrorMessage(error));
      setDemoPending(null);
      return;
    }
    setRedirecting(true);
    const role = isRole(data.user.role) ? data.user.role : "CUSTOMER";
    router.replace(safeRedirectPath(next, homeFor(role)));
    router.refresh();
  }

  const busy = isSubmitting || redirecting;

  function signInAsDemo(key: DemoAccountKey) {
    setDemoPending(key);
    setValue("email", demoAccounts[key].email, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
    void handleSubmit(signIn)();
  }

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-labelledby="demo-accounts"
        className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4"
      >
        <div className="flex flex-col gap-1">
          <h2 id="demo-accounts" className="text-sm font-medium">
            Exploring the demo?
          </h2>
          <p className="text-sm text-ink-muted">
            Sign in with one click, or use any demo email with the password{" "}
            <code className="rounded-xs bg-surface-muted px-1 font-mono text-xs">{DEMO_PASSWORD}</code>.
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {(Object.keys(demoAccounts) as DemoAccountKey[]).map((key) => {
            const account = demoAccounts[key];
            return (
              <li key={key} className="flex items-center justify-between gap-4">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{account.label}</p>
                  <p className="truncate text-ink-muted">{account.email}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={demoPending === key && busy}
                  disabled={busy}
                  onClick={() => signInAsDemo(key)}
                  aria-label={`Sign in as the demo ${account.label.toLowerCase()}`}
                >
                  Sign in
                </Button>
              </li>
            );
          })}
        </ul>
      </section>

      <form noValidate onSubmit={handleSubmit(signIn)} className="flex flex-col gap-6">
        {serverError ? <FormAlert>{serverError}</FormAlert> : null}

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
          required
          labelAction={
            <Link
              href="/forgot-password"
              className="rounded-xs text-sm text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:focus-ring"
            >
              Forgot password?
            </Link>
          }
        >
          {(control) => (
            <PasswordInput {...control} {...register("password")} autoComplete="current-password" />
          )}
        </Field>

        <div className="flex min-h-touch items-center gap-3">
          <Controller
            control={control}
            name="rememberMe"
            render={({ field }) => (
              <Checkbox
                id="remember-me"
                checked={field.value ?? true}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
              />
            )}
          />
          <Label htmlFor="remember-me" className="font-normal">
            Keep me signed in for 30 days
          </Label>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={busy && demoPending === null}>
          Sign in
        </Button>

        {googleEnabled ? (
          <>
            <OrDivider />
            <GoogleButton callbackURL={safeRedirectPath(next, "/account")} onError={setServerError} />
          </>
        ) : null}
      </form>

      <p className="text-sm text-ink-muted">
        New to Nord &amp; Clay?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
