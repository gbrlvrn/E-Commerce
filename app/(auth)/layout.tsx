import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";

/** Sign-in, sign-up and password pages: the store's frame without the shopping chrome. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="container-page flex h-header items-center justify-between">
        <Wordmark />
        <Link
          href="/"
          className="inline-flex min-h-touch items-center rounded-xs text-sm text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:focus-ring"
        >
          Back to the store
        </Link>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="flex flex-1 justify-center px-4 pt-8 pb-24 outline-none md:pt-16"
      >
        <div className="flex w-full max-w-[400px] flex-col gap-8">{children}</div>
      </main>
    </div>
  );
}
