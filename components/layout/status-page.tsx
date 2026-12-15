import type { ReactNode } from "react";

/** Shared layout for 404 and error pages: editorial, calm, always with a way forward. */
export function StatusPage({
  code,
  title,
  description,
  children,
}: {
  code: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="container-page grid min-h-[60dvh] items-center py-24">
      <div className="flex max-w-2xl flex-col gap-6">
        <p className="font-mono text-sm text-ink-muted tabular">{code}</p>
        <h1 className="font-display text-4xl tracking-display text-balance">{title}</h1>
        <div className="max-w-prose text-md text-ink-muted">{description}</div>
        <div className="mt-2 flex flex-wrap gap-2">{children}</div>
      </div>
    </section>
  );
}
