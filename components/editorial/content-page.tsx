import type { ReactNode } from "react";

import type { ContentSection } from "@/lib/content/pages";
import { cn } from "@/lib/utils";

const updatedFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "long", timeZone: "Asia/Manila" });

/** Title, intro and optional "last updated" line shared by the studio and help pages. */
export function ContentHeader({
  title,
  intro,
  updated,
  className,
}: {
  title: string;
  intro?: ReactNode;
  updated?: string;
  className?: string;
}) {
  return (
    <header className={cn("flex max-w-prose flex-col gap-4", className)}>
      <h1 className="font-display text-4xl tracking-display">{title}</h1>
      {intro ? <p className="text-lg text-ink-muted">{intro}</p> : null}
      {updated ? (
        <p className="text-sm text-ink-muted">
          Last updated{" "}
          <time dateTime={updated}>{updatedFormat.format(new Date(`${updated}T00:00:00+08:00`))}</time>
        </p>
      ) : null}
    </header>
  );
}

/** Headed prose sections, set to a readable measure. */
export function ContentSections({ sections }: { sections: ContentSection[] }) {
  return (
    <div className="flex max-w-prose flex-col gap-12">
      {sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-4">
          <h2 className="font-display text-2xl">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-base text-ink">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
