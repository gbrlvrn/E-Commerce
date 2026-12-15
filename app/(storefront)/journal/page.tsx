import type { Metadata } from "next";
import Link from "next/link";

import { EditorialImage } from "@/components/editorial/editorial-image";
import { journalDate, journalPosts } from "@/lib/content/journal";

export const metadata: Metadata = {
  title: "Journal",
  description: "Notes from the Nord & Clay studio: how things are made, glaze notes and care guides.",
  alternates: { canonical: "/journal" },
};

export default function JournalPage() {
  return (
    <div className="container-page flex flex-col gap-16 pt-12 pb-24 md:pt-16">
      <header className="grid gap-6 md:grid-cols-12">
        <h1 className="font-display text-4xl tracking-display md:col-span-6">Journal</h1>
        <p className="max-w-prose text-base text-ink-muted md:col-span-5 md:col-start-8 md:self-end">
          Occasional notes from the studio on how things are made, what we’re testing and how to look after
          what you own.
        </p>
      </header>
      <ul className="grid gap-12 md:grid-cols-3 md:gap-6">
        {journalPosts.map((post, index) => (
          <li key={post.slug}>
            <article className="group relative flex flex-col gap-4">
              <EditorialImage
                photo={post.photo}
                ratio="4:5"
                sizes="(min-width: 768px) 33vw, 100vw"
                priority={index === 0}
                imageClassName="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] pointer-fine:group-hover:scale-[1.02]"
              />
              <div className="flex flex-col gap-2">
                <time dateTime={post.publishedOn} className="text-sm text-ink-muted">
                  {journalDate.format(new Date(post.publishedOn))}
                </time>
                <h2 className="font-display text-2xl tracking-display">
                  <Link
                    href={`/journal/${post.slug}`}
                    className="rounded-xs after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:focus-ring"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="text-base text-ink-muted">{post.excerpt}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
