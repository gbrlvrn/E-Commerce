import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductViewBeacon } from "@/features/analytics/beacon";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/tabs";
import { colorsOf, priceRange, totalStock } from "@/features/catalog/listing";
import { ProductCard } from "@/features/catalog/components/product-card";
import { ProductGallery } from "@/features/catalog/components/product/product-gallery";
import { ProductReviews } from "@/features/catalog/components/product/product-reviews";
import { ReviewPrompt } from "@/features/reviews/components/review-prompt";
import { PurchasePanel } from "@/features/catalog/components/product/purchase-panel";
import { formatRating, RatingStars } from "@/features/catalog/components/rating-stars";
import { getCatalog, getPairings, getProduct, getProductReviews } from "@/features/catalog/queries";
import type { ProductDetail, ReviewSummary } from "@/features/catalog/types";
import { formatMoney } from "@/lib/money";
import { absoluteUrl, breadcrumbJsonLd, JsonLd } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateStaticParams() {
  const catalog = await getCatalog();
  return catalog.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  return {
    title: product.name,
    description: product.seoDescription ?? product.summary,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.name,
      description: product.summary,
      // No `images`: the colocated opengraph-image.tsx draws the share card.
    },
  };
}

function productJsonLd(product: ProductDetail, summary: ReviewSummary | null) {
  const range = priceRange(product.variants);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.variants[0]?.sku,
    image: product.images.map((image) => image.url),
    material: product.material,
    brand: { "@type": "Brand", name: site.name },
    url: absoluteUrl(`/products/${product.slug}`),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "PHP",
      lowPrice: (range.min / 100).toFixed(2),
      highPrice: (range.max / 100).toFixed(2),
      offerCount: product.variants.length,
      availability: totalStock(product) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(summary
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: formatRating(summary.average),
            reviewCount: summary.count,
          },
        }
      : {}),
  };
}

const shippingCopy = `Ships from Quezon City in 1–2 working days, wrapped in recycled paper and corrugated card. Free shipping in the Philippines on orders over ${formatMoney(site.freeShippingThresholdCents)}; otherwise a flat ₱150. Metro Manila arrives in 2–3 days, the rest of the country in 4–7. Unused pieces can be returned within 30 days.`;

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [{ summary, reviews }, pairings] = await Promise.all([
    getProductReviews(product.id),
    getPairings(product.id),
  ]);
  const colors = colorsOf(product);

  return (
    <div className="container-page flex flex-col gap-24 pt-6 pb-24">
      <JsonLd data={productJsonLd(product, summary)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Shop all", path: "/shop" },
          { name: product.collection.name, path: `/shop/${product.collection.slug}` },
          { name: product.name, path: `/products/${product.slug}` },
        ])}
      />

      <div className="flex flex-col gap-6">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-muted">
            <li>
              <Link href="/shop" className="rounded-xs hover:text-ink focus-visible:focus-ring">
                Shop all
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={16} strokeWidth={1.5} />
            </li>
            <li>
              <Link
                href={`/shop/${product.collection.slug}`}
                className="rounded-xs hover:text-ink focus-visible:focus-ring"
              >
                {product.collection.name}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={16} strokeWidth={1.5} />
            </li>
            <li aria-current="page" className="text-ink">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <ProductGallery images={product.images} productName={product.name} />
          </div>

          <div className="flex flex-col gap-8 lg:col-span-5 lg:pt-6">
            <div className="flex flex-col gap-3">
              <h1 className="font-display text-4xl tracking-display">{product.name}</h1>
              <p className="max-w-prose text-md text-ink-muted">{product.summary}</p>
              {summary ? (
                <a
                  href="#reviews"
                  className="inline-flex w-fit items-center gap-2 rounded-xs text-sm text-ink-muted hover:text-ink focus-visible:focus-ring"
                >
                  <RatingStars value={summary.average} />
                  <span>
                    {formatRating(summary.average)}
                    <span className="sr-only"> out of 5</span> · {summary.count} review
                    {summary.count === 1 ? "" : "s"}
                  </span>
                </a>
              ) : null}
            </div>

            <ProductViewBeacon productId={product.id} />
            <PurchasePanel
              productId={product.id}
              productName={product.name}
              optionNames={product.optionNames}
              variants={product.variants}
            />

            <Accordion type="multiple" defaultValue={["details"]} className="border-b border-border">
              <AccordionItem value="details">
                <AccordionTrigger>Details</AccordionTrigger>
                <AccordionContent>
                  <div className="flex flex-col gap-4">
                    <p>{product.description}</p>
                    <dl className="grid grid-cols-[112px_1fr] gap-x-4 gap-y-2 text-sm">
                      <dt className="text-ink-muted">Size</dt>
                      <dd>{product.dimensions}</dd>
                      {colors.length > 0 ? (
                        <>
                          <dt className="text-ink-muted">
                            {product.optionNames.includes("Glaze") ? "Glazes" : "Colors"}
                          </dt>
                          <dd>{colors.join(", ")}</dd>
                        </>
                      ) : null}
                    </dl>
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="care">
                <AccordionTrigger>Materials and care</AccordionTrigger>
                <AccordionContent>
                  <div className="flex flex-col gap-3">
                    <p>{product.materials}</p>
                    <p>{product.care}</p>
                  </div>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="shipping">
                <AccordionTrigger>Shipping and returns</AccordionTrigger>
                <AccordionContent>
                  <p>
                    {shippingCopy}{" "}
                    <Link
                      href="/shipping-returns"
                      className="rounded-xs underline underline-offset-4 focus-visible:focus-ring"
                    >
                      Shipping and returns policy
                    </Link>
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </div>

      <ProductReviews
        summary={summary}
        reviews={reviews}
        prompt={
          <Suspense fallback={null}>
            <ReviewPrompt productId={product.id} productName={product.name} slug={product.slug} />
          </Suspense>
        }
      />

      {pairings.length > 0 ? (
        <section aria-labelledby="pairings-heading" className="flex flex-col gap-8">
          <h2 id="pairings-heading" className="font-display text-3xl tracking-display">
            Pairs well with
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
            {pairings.map((pairing) => (
              <li key={pairing.id}>
                <ProductCard product={pairing} sizes="(min-width: 768px) 25vw, 50vw" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
