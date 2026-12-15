import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { can } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";

import { Controls } from "./_components/controls";
import { Feedback } from "./_components/feedback";
import { FormDemo } from "./_components/form-demo";
import { Foundations } from "./_components/foundations";
import { Overlays } from "./_components/overlays";

export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

const toc = [
  { id: "color", label: "Color" },
  { id: "type", label: "Typography" },
  { id: "spacing", label: "Spacing" },
  { id: "buttons", label: "Buttons" },
  { id: "inputs", label: "Form controls" },
  { id: "badges", label: "Badges" },
  { id: "overlays", label: "Overlays" },
  { id: "disclosure", label: "Tabs & accordion" },
  { id: "feedback", label: "States" },
  { id: "forms", label: "Validation" },
];

/**
 * Every component in every state. Open to everyone in development; in
 * production only to signed-in staff and admins (anyone else gets a 404).
 */
export default function StyleguidePage() {
  if (process.env.NODE_ENV !== "production") return <Styleguide />;
  return (
    <Suspense fallback={null}>
      <TeamOnlyStyleguide />
    </Suspense>
  );
}

async function TeamOnlyStyleguide() {
  const user = await getCurrentUser();
  if (!can(user?.role, "styleguide:view")) notFound();
  return <Styleguide />;
}

function Styleguide() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-border bg-bg">
        <div className="container-page flex h-header items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Wordmark />
            <span className="hidden font-mono text-xs text-ink-muted sm:inline">Design system</span>
          </div>
          <nav aria-label="Styleguide sections" className="hidden overflow-x-auto lg:block">
            <ul className="flex gap-4 text-sm">
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="inline-flex min-h-8 items-center rounded-xs whitespace-nowrap text-ink-muted hover:text-ink focus-visible:focus-ring"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="container-page pb-24 outline-none">
        <div className="flex max-w-prose flex-col gap-4 py-16">
          <h1 className="font-display text-5xl tracking-display">Nord &amp; Clay design system</h1>
          <p className="text-md text-ink-muted">
            Tokens, components and states for the storefront and back office. Source of truth for color is{" "}
            <code className="font-mono text-sm">lib/design/tokens.ts</code>; the full rationale lives in{" "}
            <code className="font-mono text-sm">docs/design-system.md</code>.
          </p>
          <p className="text-sm text-ink-muted">
            <Link href="/" className="rounded-xs underline underline-offset-4 focus-visible:focus-ring">
              Storefront
            </Link>{" "}
            ·{" "}
            <Link href="/admin" className="rounded-xs underline underline-offset-4 focus-visible:focus-ring">
              Admin
            </Link>
          </p>
        </div>
        <Foundations />
        <Controls />
        <Overlays />
        <Feedback />
        <FormDemo />
      </main>
    </div>
  );
}
