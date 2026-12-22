import { ArrowRight, Hand, Leaf, PackageCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { EditorialImage } from "@/components/editorial/editorial-image";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { AccountDeletedNotice } from "@/features/account/components/account-deleted-notice";
import { ProductCard } from "@/features/catalog/components/product-card";
import { getCatalog, getCollections } from "@/features/catalog/queries";
import { CollectionExplorer } from "@/features/home/collection-explorer";
import { HeroHeadline, HeroImageSettle } from "@/features/home/hero";
import { LazyNewsletterForm } from "@/features/home/lazy-newsletter-form";
import { ProductRail } from "@/features/home/product-rail";
import { editorialPhotos } from "@/lib/content/editorial-photos";
import { journalDate, journalPosts } from "@/lib/content/journal";
import { unsplashSource } from "@/lib/images/photos";
import { JsonLd, organizationJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

function SectionHeading({
  id,
  title,
  link,
}: {
  id: string;
  title: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <h2 id={id} className="font-display text-3xl tracking-display">
        {title}
      </h2>
      {link ? (
        <Link
          href={link.href}
          className="group inline-flex min-h-touch shrink-0 items-center gap-2 rounded-xs text-sm font-medium text-ink hover:underline hover:underline-offset-4 focus-visible:focus-ring"
        >
          {link.label}
          <ArrowRight
            aria-hidden="true"
            size={16}
            strokeWidth={1.5}
            className="transition-transform duration-[var(--dur-fast)] motion-safe:group-hover:translate-x-1"
          />
        </Link>
      ) : null}
    </div>
  );
}

export default async function HomePage() {
  const [catalog, collections] = await Promise.all([getCatalog(), getCollections()]);
  const collectionOptions = collections
    .filter((collection) => collection.productCount > 0)
    .map((collection) => {
      const products = catalog
        .filter((product) => product.collection.slug === collection.slug)
        .sort((a, b) => Number(b.featured) - Number(a.featured) || a.position - b.position)
        .slice(0, 4);
      return {
        slug: collection.slug,
        name: collection.name,
        count: collection.productCount,
        content: (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-6 rounded-lg bg-surface-muted p-6 lg:col-span-4">
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-2xl tracking-display">{collection.name}</h3>
                <p className="text-base text-ink-muted">{collection.description}</p>
                <Button asChild variant="secondary" className="w-fit">
                  <Link href={`/shop/${collection.slug}`}>
                    Shop {collection.name.toLowerCase()}
                    <ArrowRight aria-hidden="true" size={16} />
                  </Link>
                </Button>
              </div>
              {collection.image ? (
                <div className="relative mt-auto hidden aspect-square overflow-hidden rounded-md bg-bg sm:block">
                  <Image
                    src={collection.image.url}
                    alt={collection.image.alt}
                    fill
                    sizes="(min-width: 1024px) 30vw, 100vw"
                    quality={70}
                    placeholder={collection.image.blurDataUrl ? "blur" : "empty"}
                    blurDataURL={collection.image.blurDataUrl ?? undefined}
                    className="object-cover"
                  />
                </div>
              ) : null}
            </div>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3 md:grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] md:gap-6 lg:col-span-8">
              {products.map((product) => (
                <li key={product.id} className="min-w-0">
                  <ProductCard product={product} sizes="(min-width: 1024px) 30vw, 50vw" />
                </li>
              ))}
            </ul>
          </div>
        ),
      };
    });
  const newArrivals = [...catalog]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 8);
  const hero = editorialPhotos.hero;

  return (
    <div className="flex flex-col gap-16 pb-24 md:gap-24">
      <JsonLd data={organizationJsonLd()} />
      <Suspense fallback={null}>
        <AccountDeletedNotice />
      </Suspense>

      <section className="container-page grid items-center gap-8 pt-8 md:grid-cols-12 md:gap-8 md:pt-12">
        <div className="flex min-w-0 flex-col gap-6 md:col-span-6 md:py-8">
          <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
            <span aria-hidden="true" className="size-2 rounded-full bg-accent" />A little slower. A little
            more considered.
          </p>
          <HeroHeadline
            className="font-display text-5xl tracking-display"
            lines={[
              "Made slowly,",
              "by hand.",
              <span key="everyday" className="text-accent">
                For every day.
              </span>,
            ]}
          />
          <p className="max-w-[42ch] text-md text-ink-muted">
            Thoughtful stoneware, soft linen, and small objects that make the everyday feel a little more
            special. Made in small batches in Quezon City.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="group rounded-full">
              <Link href="/shop">
                Shop all pieces
                <ArrowRight
                  aria-hidden="true"
                  size={18}
                  className="transition-transform duration-150 motion-safe:group-hover:translate-x-1"
                />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="rounded-full">
              <Link href="/journal/nine-days-of-a-mug">How a mug is made</Link>
            </Button>
          </div>
          <p className="text-sm text-ink-muted">Designed to be kept. Made to be used.</p>
        </div>
        <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-muted md:col-span-6 md:aspect-[4/5]">
          <HeroImageSettle className="absolute inset-0">
            <Image
              src={unsplashSource(hero.id, "4:5").url}
              alt={hero.alt}
              fill
              preload
              sizes="(min-width: 1440px) 680px, (min-width: 768px) 50vw, 100vw"
              quality={70}
              placeholder="blur"
              blurDataURL={hero.blurDataUrl}
              className="object-cover"
            />
          </HeroImageSettle>
          <Link
            href="/shop/tableware"
            className="group absolute right-4 bottom-4 left-4 flex min-h-touch items-center justify-between gap-4 rounded-md border border-border bg-surface p-4 text-ink focus-visible:focus-ring sm:right-6 sm:bottom-6 sm:left-6"
          >
            <span className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-muted">THE EVERYDAY COLLECTION</span>
              <span className="text-base font-semibold">Good company for your table.</span>
            </span>
            <span className="flex size-touch shrink-0 items-center justify-center rounded-full bg-surface-muted transition-colors duration-150 group-hover:bg-accent-soft group-hover:text-accent">
              <ArrowRight aria-hidden="true" size={20} />
            </span>
          </Link>
        </div>
      </section>

      <div className="container-page">
        <ul className="grid gap-6 border-y border-border py-8 sm:grid-cols-3">
          {[
            { icon: Hand, title: "Made by hand", detail: "Small batches. No two quite alike." },
            { icon: Leaf, title: "Considered materials", detail: "Honest stoneware and natural linen." },
            { icon: PackageCheck, title: "Packed with care", detail: "From our studio to your doorstep." },
          ].map(({ icon: Icon, title, detail }) => (
            <li key={title} className="flex items-center gap-4">
              <span className="flex size-touch shrink-0 items-center justify-center rounded-full bg-surface-muted text-accent">
                <Icon aria-hidden="true" size={22} strokeWidth={1.5} />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-1 text-sm text-ink-muted">{detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {collectionOptions.length ? (
        <section aria-labelledby="collections-heading" className="container-page flex flex-col gap-8">
          <SectionHeading
            id="collections-heading"
            title="Find your everyday."
            link={{ href: "/shop", label: "Explore all pieces" }}
          />
          <CollectionExplorer collections={collectionOptions} />
        </section>
      ) : null}

      <Reveal>
        <section aria-labelledby="new-heading" className="container-page flex flex-col gap-2">
          <SectionHeading
            id="new-heading"
            title="New from the kiln"
            link={{ href: "/shop?sort=newest", label: "Shop newest" }}
          />
          <ProductRail
            label="New arrivals"
            items={newArrivals.map((product) => ({
              id: product.id,
              card: (
                <ProductCard
                  product={product}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 40vw, 72vw"
                />
              ),
            }))}
          />
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="story-heading" className="bg-surface-muted py-24">
          <div className="container-page grid items-center gap-12 md:grid-cols-12">
            <EditorialImage
              photo={editorialPhotos.studio}
              ratio="3:2"
              sizes="(min-width: 768px) 58vw, 100vw"
              className="rounded-lg md:col-span-7"
            />
            <div className="flex flex-col gap-6 md:col-span-5">
              <h2 id="story-heading" className="font-display text-4xl tracking-display">
                A studio of four, one kiln and a lot of patience
              </h2>
              <p className="max-w-prose text-base text-ink-muted">
                We started in 2019 in a garage in Quezon City with a secondhand wheel. We still throw every
                piece ourselves, fire twice a week and open the kiln together. What comes out isn’t uniform,
                and we’ve stopped trying to make it so.
              </p>
              <p className="max-w-prose text-base text-ink-muted">
                Our linen is sewn by a family workroom in Marikina from flax we import ourselves, in runs of
                thirty pieces at a time.
              </p>
              <Button asChild variant="secondary" className="w-fit">
                <Link href="/journal/nine-days-of-a-mug">Read: nine days in the life of a mug</Link>
              </Button>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="journal-heading" className="container-page flex flex-col gap-8">
          <SectionHeading
            id="journal-heading"
            title="From the journal"
            link={{ href: "/journal", label: "All posts" }}
          />
          <ul className="grid gap-12 md:grid-cols-3 md:gap-6">
            {journalPosts.map((post) => (
              <li key={post.slug}>
                <article className="group relative flex flex-col gap-4">
                  <EditorialImage photo={post.photo} ratio="3:2" sizes="(min-width: 768px) 33vw, 100vw" />
                  <div className="flex flex-col gap-1">
                    <time dateTime={post.publishedOn} className="text-sm text-ink-muted">
                      {journalDate.format(new Date(post.publishedOn))}
                    </time>
                    <h3 className="text-lg text-ink">
                      <Link
                        href={`/journal/${post.slug}`}
                        className="rounded-xs group-hover:underline group-hover:underline-offset-4 after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:focus-ring"
                      >
                        {post.title}
                      </Link>
                    </h3>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="newsletter-heading" className="container-page">
          <div className="grid gap-8 rounded-lg border border-border bg-surface p-6 md:grid-cols-12 md:p-12">
            <div className="flex flex-col gap-3 md:col-span-5">
              <h2 id="newsletter-heading" className="font-display text-3xl tracking-display">
                Letters from the studio
              </h2>
              <p className="max-w-prose text-base text-ink-muted">
                New batches, kiln seconds and the odd glaze experiment. Subscribers hear about restocks first.
              </p>
            </div>
            <div className="md:col-span-6 md:col-start-7">
              <LazyNewsletterForm />
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
