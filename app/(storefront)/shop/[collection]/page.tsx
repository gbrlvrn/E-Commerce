import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ShopHeader } from "@/features/catalog/components/shop/shop-header";
import { ShopResults, ShopResultsSkeleton } from "@/features/catalog/components/shop/shop-results";
import { getCollection, getCollections } from "@/features/catalog/queries";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo";

export async function generateStaticParams() {
  const collections = await getCollections();
  return collections.map((collection) => ({ collection: collection.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[collection]">): Promise<Metadata> {
  const { collection: slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return {};
  return {
    title: collection.name,
    description: collection.description,
    alternates: { canonical: `/shop/${collection.slug}` },
    openGraph: collection.image
      ? { images: [{ url: collection.image.url, alt: collection.image.alt }] }
      : undefined,
  };
}

export default async function CollectionPage({ params, searchParams }: PageProps<"/shop/[collection]">) {
  const { collection: slug } = await params;
  const [collection, collections] = await Promise.all([getCollection(slug), getCollections()]);
  if (!collection) notFound();

  const path = `/shop/${collection.slug}`;
  return (
    <div className="container-page pb-24">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Shop all", path: "/shop" },
          { name: collection.name, path },
        ])}
      />
      <ShopHeader
        title={collection.name}
        description={collection.description}
        collections={collections}
        current={collection.slug}
      />
      <Suspense fallback={<ShopResultsSkeleton />}>
        <ShopResults searchParams={searchParams} pathname={path} collectionSlug={collection.slug} />
      </Suspense>
    </div>
  );
}
