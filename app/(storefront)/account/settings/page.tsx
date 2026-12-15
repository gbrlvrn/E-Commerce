import { Info } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { DeleteAccount, PasswordForm, ProfileForm } from "@/features/account/components/settings-forms";
import { accountLock, accountLockMessages } from "@/features/account/deletion";
import { hasPassword } from "@/features/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Account settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-4xl tracking-display">Settings</h1>
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-6 border-t border-border pt-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-12"
    >
      <div className="flex flex-col gap-2">
        <h2 id={id} className="text-lg font-medium">
          {title}
        </h2>
        {description ? <p className="text-sm text-ink-muted">{description}</p> : null}
      </div>
      <div className="flex max-w-md flex-col gap-6">{children}</div>
    </section>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md bg-surface-muted p-4 text-sm">
      {/* 1lh keeps the icon centred on the first line of text. */}
      <span className="flex h-[1lh] shrink-0 items-center text-ink-muted">
        <Info aria-hidden="true" size={16} strokeWidth={1.5} />
      </span>
      <span>{children}</span>
    </p>
  );
}

async function Settings() {
  const user = await requireUser("/account/settings");
  const passwordSignIn = await hasPassword(user.id);
  const credentialsLock = accountLock(user, "credentials");
  const deleteLock = accountLock(user, "delete");

  return (
    <div className="flex flex-col gap-12">
      {credentialsLock ? <Note>{accountLockMessages[credentialsLock]}</Note> : null}

      <Section id="profile-heading" title="Profile">
        <ProfileForm name={user.name} locked={credentialsLock !== null} />
        <p className="text-sm text-ink-muted">
          Email: <span className="break-all text-ink">{user.email}</span>. To use a different email, write to
          the studio and we’ll move your account.
        </p>
      </Section>

      <Section
        id="password-heading"
        title="Password"
        description="Changing it signs you out on every other device."
      >
        {passwordSignIn ? (
          <PasswordForm locked={credentialsLock !== null} />
        ) : (
          <Note>You sign in with Google, so there’s no password to change here.</Note>
        )}
      </Section>

      <Section
        id="delete-heading"
        title="Delete account"
        description="Permanently remove your account and saved details."
      >
        {deleteLock ? (
          <Note>{accountLockMessages[deleteLock]}</Note>
        ) : (
          <DeleteAccount email={user.email} needsPassword={passwordSignIn} />
        )}
      </Section>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-12" aria-busy="true" aria-label="Loading your settings">
      <Skeleton className="h-[160px] w-full" />
      <Skeleton className="h-[280px] w-full" />
    </div>
  );
}
