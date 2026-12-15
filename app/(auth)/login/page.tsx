import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginForm } from "@/components/auth/login-form";
import { googleSignInEnabled } from "@/lib/auth/server";
import { redirectIfSignedIn } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

async function LoginGate({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  await redirectIfSignedIn(nextPath);
  return <LoginForm next={nextPath} googleEnabled={googleSignInEnabled} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <AuthHeading title="Sign in">Track orders, save addresses and keep a wishlist.</AuthHeading>
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </>
  );
}
