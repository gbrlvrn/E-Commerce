import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-display text-3xl tracking-display text-balance">{title}</h1>
      {children ? <p className="text-ink-muted">{children}</p> : null}
    </div>
  );
}
