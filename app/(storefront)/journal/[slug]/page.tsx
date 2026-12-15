import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EditorialImage } from "@/components/editorial/editorial-image";
import { getJournalPost, journalDate, journalPosts } from "@/lib/content/journal";
import { unsplashSource } from "@/lib/images/photos";
import { absoluteUrl, breadcrumbJsonLd, JsonLd } from "@/lib/seo";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return journalPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getJournalPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/journal/${post.slug}` },
    openGraph: {
      type: "article",
      publishedTime: post.publishedOn,
      images: [{ url: unsplashSource(post.photo.id, "3:2").url, alt: post.photo.alt }],
    },
  };
}

export default async function JournalPostPage({ params }: PageProps<"/journal/[slug]">) {
  const { slug } = await params;
  const post = getJournalPost(slug);
  if (!post) notFound();

  return (
    <article className="container-page flex flex-col gap-12 pt-8 pb-24">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.publishedOn,
          image: unsplashSource(post.photo.id, "3:2").url,
          author: { "@type": "Organization", name: site.name },
          publisher: { "@type": "Organization", name: site.name },
          mainEntityOfPage: absoluteUrl(`/journal/${post.slug}`),
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Journal", path: "/journal" },
          { name: post.title, path: `/journal/${post.slug}` },
        ])}
      />
      <Link
        href="/journal"
        className="inline-flex w-fit items-center gap-2 rounded-xs text-sm text-ink-muted hover:text-ink focus-visible:focus-ring"
      >
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} />
        All journal posts
      </Link>

      <header className="mx-auto flex w-full max-w-prose flex-col gap-4">
        <time dateTime={post.publishedOn} className="text-sm text-ink-muted">
          {journalDate.format(new Date(post.publishedOn))}
        </time>
        <h1 className="font-display text-4xl tracking-display text-balance">{post.title}</h1>
        <p className="text-md text-ink-muted">{post.excerpt}</p>
      </header>

      <EditorialImage
        photo={post.photo}
        ratio="3:2"
        sizes="(min-width: 1440px) 1280px, 100vw"
        priority
        className="mx-auto w-full max-w-[1120px]"
      />
      <p className="mx-auto -mt-8 w-full max-w-[1120px] text-xs text-ink-muted">{post.photo.alt}</p>

      <div className="mx-auto flex w-full max-w-prose flex-col gap-6 text-base">
        {post.blocks.map((block, index) => {
          switch (block.type) {
            case "heading":
              return (
                <h2 key={index} className="pt-4 font-display text-2xl tracking-display">
                  {block.text}
                </h2>
              );
            case "quote":
              return (
                <figure key={index} className="my-4 border-l-2 border-accent pl-6">
                  <blockquote className="font-display text-2xl tracking-display">“{block.text}”</blockquote>
                  <figcaption className="mt-2 text-sm text-ink-muted">{block.cite}</figcaption>
                </figure>
              );
            case "paragraph":
              return <p key={index}>{block.text}</p>;
          }
        })}
      </div>
    </article>
  );
}
