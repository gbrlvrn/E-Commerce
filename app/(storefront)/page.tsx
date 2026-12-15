import { ArrowRight } from "lucide-react";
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

const FEATURED_COLLECTION = "tableware";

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
    <div className="flex items-end justify-between gap-6">
      <h2 id={id} className="font-display text-3xl tracking-display">
        {title}
      </h2>
      {link ? (
        <Link
          href={link.href}
          className="group inline-flex shrink-0 items-center gap-2 rounded-xs text-sm text-ink hover:underline hover:underline-offset-4 focus-visible:focus-ring"
        >
          {link.label}
          <ArrowRight
            aria-hidden="true"
            size={16}
            strokeWidth={1.5}
            className="transition-transform duration-[var(--dur-fast)] group-hover:translate-x-1"
          />
        </Link>
      ) : null}
    </div>
  );
}

export default async function HomePage() {
  const [catalog, collections] = await Promise.all([getCatalog(), getCollections()]);
  const featuredCollection = collections.find((collection) => collection.slug === FEATURED_COLLECTION);
  const featuredProducts = catalog
    .filter((product) => product.collection.slug === FEATURED_COLLECTION)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.position - b.position)
    .slice(0, 4);
  const newArrivals = [...catalog]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 8);
  const hero = editorialPhotos.hero;

  return (
    <div className="flex flex-col gap-24 pb-24 md:gap-32">
      <JsonLd data={organizationJsonLd()} />
      <Suspense fallback={null}>
        <AccountDeletedNotice />
      </Suspense>

      {/* Hero: copy on the left, photo on the right, never centered. */}
      <section className="container-page grid items-end gap-8 pt-8 md:grid-cols-12 md:gap-12 md:pt-12">
        <div className="flex flex-col gap-8 md:col-span-6 md:pb-12">
          <p className="text-sm text-ink-muted">Stoneware, linen and small objects from Quezon City</p>
          <HeroHeadline
            className="font-display text-5xl tracking-display"
            lines={[
              "Made slowly,",
              "by hand,",
              <span key="batches" className="italic">
                in small batches.
              </span>,
            ]}
          />
          <p className="max-w-prose text-md text-ink-muted">
            Every cup is thrown on the wheel and glazed in our studio, so no two are quite the same. Linen is
            cut and sewn a few pieces at a time and washed once to soften before it ships.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg">
              <Link href="/shop">
                Shop all pieces <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/journal/nine-days-of-a-mug">How a mug is made</Link>
            </Button>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-xs bg-surface-muted md:col-span-6">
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
        </div>
      </section>

      {featuredCollection ? (
        <Reveal>
          <section
            aria-labelledby="featured-heading"
            className="container-page grid gap-8 lg:grid-cols-12 lg:gap-12"
          >
            <div className="flex flex-col gap-6 lg:col-span-4">
              {featuredCollection.image ? (
                <div className="relative aspect-[4/5] overflow-hidden rounded-xs bg-surface-muted">
                  <Image
                    src={featuredCollection.image.url}
                    alt={featuredCollection.image.alt}
                    fill
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    quality={70}
                    placeholder={featuredCollection.image.blurDataUrl ? "blur" : "empty"}
                    blurDataURL={featuredCollection.image.blurDataUrl ?? undefined}
                    className="object-cover"
                  />
                </div>
              ) : null}
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-muted">Featured collection</p>
                <h2 id="featured-heading" className="font-display text-3xl tracking-display">
                  {featuredCollection.name}
                </h2>
                <p className="max-w-prose text-base text-ink-muted">{featuredCollection.description}</p>
                <Button asChild variant="secondary" className="w-fit">
                  <Link href={`/shop/${featuredCollection.slug}`}>
                    Shop {featuredCollection.name.toLowerCase()} ({featuredCollection.productCount})
                  </Link>
                </Button>
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:col-span-8">
              {featuredProducts.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} sizes="(min-width: 1024px) 30vw, 50vw" />
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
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
              className="md:col-span-7"
            />
            <div className="flex flex-col gap-6 md:col-span-5">
              <h2 id="story-heading" className="font-display text-4xl tracking-display">
                A studio of four, one kiln and a lot of patience
              </h2>
              <p className="max-w-prose text-base text-ink-muted">
                Nord &amp; Clay started in 2019 in a garage in Quezon City with a secondhand wheel. We still
                throw every piece ourselves, fire twice a week and open the kiln together. What comes out
                isn’t uniform, and we’ve stopped trying to make it so.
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
          <div className="grid gap-8 border-t border-border pt-12 md:grid-cols-12">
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
