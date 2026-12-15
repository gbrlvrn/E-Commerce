import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { AuthHeading } from "@/components/auth/auth-heading";
import { FormAlert } from "@/components/ui/form-alert";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

/** Better Auth redirects here with ?token=… or, for an expired or used link, ?error=INVALID_TOKEN. */
async function ResetGate({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token, error } = await searchParams;
  if (typeof token !== "string" || token.length === 0 || error) {
    return (
      <div className="flex flex-col gap-6">
        <FormAlert>This reset link has expired or was already used. Links work once, for one hour.</FormAlert>
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <>
      <AuthHeading title="Choose a new password" />
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <ResetGate searchParams={searchParams} />
      </Suspense>
    </>
  );
}
