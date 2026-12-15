import type { ReactNode } from "react";

export function Section({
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
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-border py-16">
      <div className="mb-8 flex max-w-prose flex-col gap-2">
        <h2 id={`${id}-title`} className="font-display text-3xl tracking-display">
          {title}
        </h2>
        {description ? <p className="text-base text-ink-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Specimen({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="mb-3 font-mono text-xs text-ink-muted">{label}</p>
      {children}
    </div>
  );
}
