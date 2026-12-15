import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { AuthHeading } from "@/components/auth/auth-heading";
import { RegisterForm } from "@/components/auth/register-form";
import { googleSignInEnabled } from "@/lib/auth/server";
import { redirectIfSignedIn } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

async function RegisterGate({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  await redirectIfSignedIn(nextPath);
  return <RegisterForm next={nextPath} googleEnabled={googleSignInEnabled} />;
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <>
      <AuthHeading title="Create an account">
        Check out faster, follow every order and save pieces for later.
      </AuthHeading>
      <Suspense fallback={<AuthFormSkeleton fields={4} />}>
        <RegisterGate searchParams={searchParams} />
      </Suspense>
    </>
  );
}
