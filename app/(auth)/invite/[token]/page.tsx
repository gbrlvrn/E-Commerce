import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { AuthHeading } from "@/components/auth/auth-heading";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { orderDate } from "@/features/account/format";
import { AcceptInvite } from "@/features/admin/team/components/accept-invite";
import { findInvite } from "@/features/admin/team/invite-lookup";
import { ROLE_LABELS } from "@/features/admin/team/rules";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Join the team",
  robots: { index: false },
  // The token is in the path: never send it to another site in a Referer header.
  referrer: "no-referrer",
};

const STATE_MESSAGES = {
  accepted: "This invitation was already accepted.",
  revoked: "This invitation was withdrawn. Ask an admin to send a new one.",
  expired: "This invitation has expired. Ask an admin to resend it.",
} as const;

async function InviteGate({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  await io();
  const invite = await findInvite(token, new Date());
  if (!invite) {
    return (
      <FormAlert>
        This invitation link isn’t valid. Check that you copied all of it, or ask for a new one.
      </FormAlert>
    );
  }
  if (invite.state !== "pending") return <FormAlert>{STATE_MESSAGES[invite.state]}</FormAlert>;

  const roleLabel = ROLE_LABELS[invite.role];
  const intro = (
    <p className="text-ink-muted">
      {invite.inviterName ?? "An admin"} invited <span className="font-medium text-ink">{invite.email}</span>{" "}
      to the Nord &amp; Clay team as {roleLabel.toLowerCase()}. The link works until{" "}
      {orderDate.format(invite.expiresAt)}.
    </p>
  );

  const user = await getCurrentUser();
  if (!user) {
    const next = encodeURIComponent(`/invite/${token}`);
    return (
      <div className="flex flex-col gap-6">
        {intro}
        <p className="text-ink-muted">Sign in with that address, or create an account with it, to accept.</p>
        <div className="flex flex-col gap-3">
          <Button asChild size="lg" className="w-full">
            <Link href={`/login?next=${next}`}>Sign in</Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="w-full">
            <Link href={`/register?next=${next}`}>Create an account</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (user.email.toLowerCase() !== invite.email) {
    return (
      <div className="flex flex-col gap-6">
        {intro}
        <FormAlert>
          You’re signed in as {user.email}. Sign out, then sign in as {invite.email} to accept.
        </FormAlert>
        <SignOutButton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {intro}
      <AcceptInvite token={token} roleLabel={roleLabel} />
    </div>
  );
}

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <>
      <AuthHeading title="Join the team" />
      <Suspense fallback={<AuthFormSkeleton fields={1} />}>
        <InviteGate params={params} />
      </Suspense>
    </>
  );
}
