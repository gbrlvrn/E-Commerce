import { AccountNav } from "@/features/account/components/account-nav";

/**
 * Account shell. The navigation is static; each page checks the session
 * itself (inside Suspense) so the shell still prerenders. proxy.ts already
 * sends visitors without a session cookie to sign in.
 */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-8 pt-8 pb-24 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12 lg:pt-12">
      <aside className="lg:sticky lg:top-[calc(var(--header-height)+48px)] lg:self-start">
        <AccountNav />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
